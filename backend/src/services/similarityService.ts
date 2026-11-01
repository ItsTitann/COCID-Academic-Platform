import axios from 'axios';
import path from 'path';
import fs from 'fs';
import { prisma } from '../prisma/client.js';
import { configService } from './configService.js';
import { notificationService } from './notificationService.js';

const AI_URL = process.env.AI_SERVICES_URL || 'http://localhost:8000/api/v1';

export interface MatchSourceData {
  id: string;
  name: string;
  url: string;
  type: 'Repositorio Institucional' | 'Revista Indexada (SciELO)' | 'Artículo Científico (IEEE)' | 'Publicación Académica (Dialnet)' | 'Base de Datos Redalyc';
  similarity: number;
  matchedPassagesCount: number;
  categoryColor: string; // #2563EB (Azul), #D4AF37 (Dorado), #14B8A6 (Turquesa)
}

export interface MatchedFragmentData {
  id: string;
  pageNumber: number;
  sourceId: string;
  sourceName: string;
  type: 'DIRECT_MATCH' | 'PARAPHRASE' | 'AI_GENERATED';
  originalText: string;
  matchedText: string;
  similarityScore: number;
  tagColor: 'blue' | 'gold' | 'turquoise';
}

export interface PageDocumentData {
  pageNumber: number;
  title: string;
  paragraphs: {
    id: string;
    text: string;
    highlight?: {
      type: 'DIRECT_MATCH' | 'PARAPHRASE' | 'AI_GENERATED';
      fragmentId: string;
      sourceName: string;
      score: number;
    };
  }[];
}

export interface MatchesDataStructure {
  summary: {
    riskLevel: 'BAJO' | 'MODERADO' | 'ALTO';
    interpretation: string;
    analyzedAt: string;
    engineVersion: string;
    tokensConsumed?: number;
    batchMode?: string;
  };
  sources: MatchSourceData[];
  fragments: MatchedFragmentData[];
  pages: PageDocumentData[];
}

function isSameDay(date1: Date | null, date2: Date): boolean {
  if (!date1) return false;
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

export const similarityService = {
  /**
   * Consulta la cuota diaria de análisis del usuario (máx. 10 escaneos por día)
   */
  getDailyQuota: async (userId: string) => {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, dailyScansCount: true, lastScanDate: true, rol: true },
    });

    if (!user) {
      throw new Error('Usuario no encontrado.');
    }

    const now = new Date();
    const isToday = isSameDay(user.lastScanDate, now);
    const dailyScansCount = isToday ? (user.dailyScansCount || 0) : 0;
    const maxDailyScans = 10;
    const remainingScans = Math.max(0, maxDailyScans - dailyScansCount);

    return {
      dailyScansCount,
      maxDailyScans,
      remainingScans,
      hasQuota: dailyScansCount < maxDailyScans,
    };
  },

  /**
   * Consume 1 escaneo de la cuota diaria del usuario o bloquea la acción si ya consumió 10
   */
  consumeDailyScan: async (userId: string) => {
    const quota = await similarityService.getDailyQuota(userId);

    if (!quota.hasQuota) {
      // Registrar notificación institucional advirtiendo que la cuota se renovará mañana
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);

      const existingNotif = await prisma.notification.findFirst({
        where: {
          userId,
          type: 'SYSTEM_ALERT',
          title: { contains: 'Cuota Diaria' },
          createdAt: { gte: startOfToday },
        },
      });

      if (!existingNotif) {
        const endOfToday = new Date();
        endOfToday.setHours(23, 59, 59, 999);

        await notificationService.createNotification(
          userId,
          '⚠️ Cuota Diaria de Análisis Alcanzada (10/10)',
          'Has alcanzado el límite máximo diario de 10 análisis de manuscritos en la plataforma COCID. Tu cuota se renovará automáticamente al inicio del día de mañana, garantizando la optimización de recursos y tokens de IA.',
          'SYSTEM_ALERT',
          null,
          endOfToday
        );
      }

      const error: any = new Error(
        'Has alcanzado el límite máximo de 10 análisis diarios. Tu cuota se renovará automáticamente mañana.'
      );
      error.code = 'DAILY_QUOTA_EXCEEDED';
      error.statusCode = 429;
      throw error;
    }

    const now = new Date();
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { lastScanDate: true, dailyScansCount: true },
    });

    const isToday = isSameDay(user?.lastScanDate || null, now);
    const newCount = isToday ? (user?.dailyScansCount || 0) + 1 : 1;

    await prisma.user.update({
      where: { id: userId },
      data: {
        dailyScansCount: newCount,
        lastScanDate: now,
      },
    });

    return {
      dailyScansCount: newCount,
      maxDailyScans: 10,
      remainingScans: Math.max(0, 10 - newCount),
      hasQuota: newCount < 10,
    };
  },

  /**
   * Registra un nuevo documento cargado en estado PENDING con validación estricta de 2 MB y cuota
   */
  uploadDocument: async (
    userId: string,
    file: {
      originalname: string;
      filename: string;
      path: string;
      mimetype: string;
      size: number;
    }
  ) => {
    // 1. Validación estricta de peso: máximo 2 MB (~5,000 palabras / 15 páginas)
    const MAX_FILE_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_FILE_SIZE) {
      throw new Error('El archivo excede el tamaño máximo permitido de 2 MB (máx. ~5,000 palabras / 15 páginas).');
    }

    // 2. Validación de cuota diaria antes de procesar el archivo
    const quota = await similarityService.getDailyQuota(userId);
    if (!quota.hasQuota) {
      await similarityService.consumeDailyScan(userId).catch(() => {});
      const error: any = new Error(
        'Has alcanzado el límite máximo de 10 análisis diarios. Tu cuota se renovará automáticamente mañana.'
      );
      error.code = 'DAILY_QUOTA_EXCEEDED';
      error.statusCode = 429;
      throw error;
    }

    // Estimación base de páginas según tamaño y tipo
    const estimatedPages = Math.max(1, Math.min(15, Math.ceil(file.size / (1024 * 60))));
    const estimatedWords = estimatedPages * 380;
    const cleanTitle = file.originalname.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');

    const report = await prisma.similarityReport.create({
      data: {
        userId,
        documentTitle: cleanTitle,
        filename: file.originalname,
        fileUrl: `/uploads/documents/${file.filename}`,
        fileSize: file.size,
        fileType: file.mimetype,
        totalPages: estimatedPages,
        totalWords: estimatedWords,
        overallScore: 0,
        aiProbability: 0,
        sourcesCount: 0,
        status: 'PENDING',
        processingMessage: 'Documento cargado correctamente',
      },
    });

    return report;
  },

  /**
   * Ejecuta el análisis de similitud académica mediante motor NLP
   */
  analyzeDocument: async (reportId: string, userId: string) => {
    // 1. Validar que el reporte pertenezca al usuario
    const existing = await prisma.similarityReport.findFirst({
      where: { id: reportId, userId },
    });

    if (!existing) {
      throw new Error('Reporte de similitud no encontrado o no autorizado.');
    }

    // 2. Consumir escaneo de la cuota diaria (bloquea si ya superó 10 hoy)
    await similarityService.consumeDailyScan(userId);

    // 3. Marcar como PROCESSING
    await prisma.similarityReport.update({
      where: { id: reportId },
      data: {
        status: 'PROCESSING',
        processingMessage: 'Analizando documento mediante NLP',
      },
    });

    try {
      // 3. Obtener configuración activa de IA desde la base de datos (dinámico, sin process.env)
      const activeAiConfig = await configService.getActiveAiConfig();
      const remainingQuota = activeAiConfig.tokenLimit - activeAiConfig.tokenUsage;

      if (remainingQuota <= 0) {
        throw new Error(
          `Cuota de tokens de IA agotada para ${activeAiConfig.providerName}. Consumo actual: ${activeAiConfig.tokenUsage.toLocaleString()} / ${activeAiConfig.tokenLimit.toLocaleString()} tokens. Por favor amplíe su límite en Configuración.`
        );
      }

      // 4. Obtener la ruta absoluta del archivo físico para extracción nativa y limpia en microservicio
      const relativePath = existing.fileUrl
        ? (existing.fileUrl.startsWith('/') ? existing.fileUrl.slice(1) : existing.fileUrl)
        : '';
      const absoluteFilePath = relativePath ? path.resolve(process.cwd(), relativePath) : '';

      // 5. Invocación HTTP al microservicio de IA inyectando dinámicamente la API Key y presupuesto
      const aiResponse = await axios.post(`${AI_URL}/similarity/analyze`, {
        title: existing.documentTitle,
        text_content: existing.documentTitle,
        file_path: absoluteFilePath,
        api_key: activeAiConfig.apiKey,
        provider: activeAiConfig.providerName,
        model: activeAiConfig.modelName || 'gemini-1.5-flash',
        endpoint_url: activeAiConfig.endpointUrl || undefined,
        token_budget: Math.min(remainingQuota, 15000),
      }, {
        headers: {
          'x-api-key': activeAiConfig.apiKey,
        },
        timeout: 120000, // 2 minutos para permitir extracción y muestreo de libros extensos
      });

      const { 
        overall_score = 0, 
        ai_probability = 0,
        total_words = 0, 
        tokens_consumed = 0, 
        batch_mode = 'STANDARD', 
        matches = [],
        pages = []
      } = aiResponse.data;

      // 6. Actualizar consumo de tokens del proveedor de IA activo usando el conteo real
      // Local RAG consume 0 tokens; Gemini consume únicamente la cuota acotada de la muestra analizada.
      const tokensToCharge = tokens_consumed > 0 
        ? tokens_consumed 
        : (activeAiConfig.apiKey ? Math.min(remainingQuota, Math.max(100, Math.ceil(Math.min(total_words, 4000) * 1.35))) : 0);

      if (tokensToCharge > 0) {
        await configService.incrementUsage(activeAiConfig.id, tokensToCharge);
      }

      // 7. Mapeo del payload de IA hacia la estructura relacional MatchesDataStructure
      // Separación de fuentes bibliográficas (institucionales o externas) frente a detección de patrones de IA
      const bibliographicMatches = (matches || []).filter(
        (m: any) =>
          !m.source_id?.startsWith('ai-') &&
          !m.source_title?.includes('Asistencia IA') &&
          !m.source_title?.includes('Patrones Sintéticos') &&
          !m.source_title?.includes('Inteligencia Artificial')
      );

      // Si no existen coincidencias bibliográficas que superen el umbral o el score es menor a 35%,
      // la Similitud Total se fija estrictamente en 0.0% (Nivel Bajo / Original)
      const effectiveOverallScore = (bibliographicMatches.length === 0 || overall_score < 35.0) ? 0.0 : overall_score;

      const sources: MatchSourceData[] = matches.map((m: any, idx: number) => {
        const isAI = m.source_id?.startsWith('ai-') || m.source_title?.includes('Inteligencia Artificial') || m.source_title?.includes('Asistencia IA');
        return {
          id: m.source_id || `src-${idx + 1}`,
          name: m.source_title || (isAI ? 'Detección de Asistencia IA (Patrones Sintéticos)' : 'Fuente Detectada'),
          url: '',
          type: 'Repositorio Institucional',
          similarity: m.similarity_percentage || 0,
          matchedPassagesCount: m.matched_fragments?.length || 0,
          categoryColor: isAI ? '#10B981' : (m.similarity_percentage >= 75 ? '#2563EB' : '#D4AF37'),
        };
      });

      const fragments: MatchedFragmentData[] = matches.flatMap((m: any) =>
        (m.matched_fragments || [])
          .filter((f: any) => {
            const isAI = m.source_id?.startsWith('ai-') || f.fragment_type === 'AI_GENERATED';
            // Solo incluir fragmentos bibliográficos si superan el umbral estricto de 35% y hay similitud global
            return isAI || (f.similarity_score >= 35.0 && effectiveOverallScore > 0);
          })
          .map((f: any, fIdx: number) => {
            const rawType = (f.fragment_type || '').toUpperCase();
            const type: 'DIRECT_MATCH' | 'PARAPHRASE' | 'AI_GENERATED' = 
              rawType === 'AI_GENERATED' 
                ? 'AI_GENERATED' 
                : (rawType === 'PARAPHRASE' || f.similarity_score < 75) 
                  ? 'PARAPHRASE' 
                  : 'DIRECT_MATCH';

            const tagColor: 'blue' | 'gold' | 'turquoise' = 
              type === 'AI_GENERATED' 
                ? 'turquoise' 
                : type === 'PARAPHRASE' 
                  ? 'gold' 
                  : 'blue';

            return {
              id: `frag-${m.source_id}-${fIdx}`,
              pageNumber: f.page_number || 1,
              sourceId: m.source_id,
              sourceName: m.source_title,
              type,
              originalText: f.original_text || '',
              matchedText: f.matched_text || '',
              similarityScore: f.similarity_score || 0,
              tagColor,
            };
          })
      );

      // Si el microservicio generó páginas estructuradas, las usamos; si no, sintetizamos a partir de fragmentos
      let pagesData: PageDocumentData[] = Array.isArray(pages) && pages.length > 0 ? pages : [];
      if (pagesData.length === 0 && fragments.length > 0) {
        const fragmentsPerPage = 4;
        const totalP = Math.ceil(fragments.length / fragmentsPerPage);
        for (let pIdx = 0; pIdx < totalP; pIdx++) {
          const slice = fragments.slice(pIdx * fragmentsPerPage, (pIdx + 1) * fragmentsPerPage);
          pagesData.push({
            pageNumber: pIdx + 1,
            title: `Página ${pIdx + 1} - Pasajes Analizados`,
            paragraphs: slice.map((f, idx) => ({
              id: `p-${pIdx + 1}-${idx}`,
              text: f.originalText,
              highlight: {
                type: f.type,
                fragmentId: f.id,
                sourceName: f.sourceName,
                score: f.similarityScore,
              },
            })),
          });
        }
      }

      const matchesData: MatchesDataStructure = {
        summary: {
          riskLevel: effectiveOverallScore <= 15 ? 'BAJO' : effectiveOverallScore <= 30 ? 'MODERADO' : 'ALTO',
          interpretation: bibliographicMatches.length === 0
            ? `Análisis procesado mediante microservicio NLP. No se detectaron coincidencias con el acervo bibliográfico institucional (Similitud: 0.0%, Nivel Bajo / Original). Probabilidad de asistencia IA: ${Math.round(Number(ai_probability) || 0)}%.`
            : `Análisis procesado mediante microservicio NLP${batch_mode === 'WINDOWED_SAMPLING' ? ' con muestreo estratificado adaptativo (Batching RAG)' : ''}. Índice de similitud global: ${effectiveOverallScore.toFixed(1)}%. Probabilidad de asistencia IA: ${Math.round(Number(ai_probability) || 0)}%. Fuentes coincidentes identificadas: ${bibliographicMatches.length}. Tokens de IA utilizados: ${tokensToCharge.toLocaleString()}.`,
          analyzedAt: new Date().toISOString(),
          engineVersion: 'COCID-NLP-FastAPI-v2.0',
          tokensConsumed: tokensToCharge,
          batchMode: batch_mode,
        },
        sources,
        fragments,
        pages: pagesData,
      };

      // 8. Actualización en base de datos con estado COMPLETED y métricas reales
      const calculatedPages = total_words > 0 ? Math.ceil(total_words / 380) : existing.totalPages;
      const updatedReport = await prisma.similarityReport.update({
        where: { id: reportId },
        data: {
          overallScore: effectiveOverallScore,
          aiProbability: Math.round(Number(ai_probability) || 0),
          sourcesCount: bibliographicMatches.length,
          totalWords: total_words || existing.totalWords,
          totalPages: Math.max(existing.totalPages, calculatedPages, pagesData.length || 1),
          matchesData: matchesData as any,
          status: 'COMPLETED',
          processingMessage: batch_mode === 'WINDOWED_SAMPLING'
            ? 'Manuscrito extenso analizado exitosamente mediante muestreo adaptativo por lotes (Batching RAG)'
            : 'Reporte generado exitosamente mediante microservicio IA',
        },
      });

      return updatedReport;
    } catch (error: any) {
      await prisma.similarityReport.update({
        where: { id: reportId },
        data: {
          status: 'FAILED',
          processingMessage: `Error al conectar con el microservicio de IA: ${error?.message || 'Fallo desconocido'}`,
        },
      });
      throw new Error(`Error en el motor de análisis de IA: ${error?.message || 'Servicio no disponible'}`);
    }
  },

  /**
   * Obtiene los resultados completos de un análisis por ID
   */
  getReportResult: async (reportId: string, userId: string) => {
    const report = await prisma.similarityReport.findFirst({
      where: { id: reportId, userId },
    });

    if (!report) {
      throw new Error('Reporte no encontrado o no tiene permisos para consultarlo.');
    }

    return report;
  },

  /**
   * Lista el historial de reportes del usuario
   */
  getUserReports: async (userId: string) => {
    return prisma.similarityReport.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        documentTitle: true,
        filename: true,
        fileSize: true,
        fileType: true,
        totalPages: true,
        totalWords: true,
        overallScore: true,
        aiProbability: true,
        sourcesCount: true,
        status: true,
        processingMessage: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  /**
   * Elimina un reporte
   */
  deleteReport: async (reportId: string, userId: string) => {
    const report = await prisma.similarityReport.findFirst({
      where: { id: reportId, userId },
    });

    if (!report) {
      throw new Error('Reporte no encontrado.');
    }

    return prisma.similarityReport.delete({
      where: { id: reportId },
    });
  },

  // ==============================================================
  // BASE DE CONOCIMIENTO INSTITUCIONAL (RAG / EMBEDDINGS)
  // ==============================================================

  /**
   * Registra un nuevo documento para la base de conocimiento institucional (status: PENDING)
   */
  uploadInstitutionalDocument: async (
    userId: string,
    title: string,
    file: {
      originalname: string;
      filename: string;
      path: string;
      mimetype: string;
      size: number;
    }
  ) => {
    const doc = await prisma.institutionalDocument.create({
      data: {
        title: title.trim(),
        fileName: file.originalname,
        fileUrl: `/uploads/institutional/${file.filename}`,
        fileSize: file.size,
        uploadedById: userId,
        status: 'PENDING',
      },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });

    // Notificar a todos los administradores activos sobre la propuesta del documento
    try {
      const uploaderName = doc.uploadedBy ? `${doc.uploadedBy.nombre} ${doc.uploadedBy.apellido}` : 'Un usuario';
      await notificationService.notifyAllAdmins(
        'Nuevo documento institucional pendiente de validación',
        `${uploaderName} ha enviado el documento "${doc.title}" para validación e indexación en la base de conocimiento institucional.`,
        'NEW_CHANGE_REQUEST',
        doc.id
      );
    } catch (notifErr) {
      console.error('Error al notificar a administradores sobre documento institucional:', notifErr);
    }

    return doc;
  },

  /**
   * Obtiene la lista de documentos institucionales pendientes de aprobación (Solo ADMIN)
   */
  getPendingInstitutionalDocuments: async () => {
    return prisma.institutionalDocument.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });
  },

  /**
   * Obtiene todos los documentos institucionales (filtrable opcionalmente por estado)
   */
  getAllInstitutionalDocuments: async (statusFilter?: 'PENDING' | 'APPROVED' | 'REJECTED') => {
    return prisma.institutionalDocument.findMany({
      where: statusFilter ? { status: statusFilter } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });
  },

  /**
   * Obtiene un documento institucional específico por su ID
   */
  getInstitutionalDocumentById: async (id: string) => {
    return prisma.institutionalDocument.findUnique({
      where: { id },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });
  },

  /**
   * Aprueba un documento institucional, lo marca como APPROVED y dispara la vectorización a FastAPI
   */
  approveInstitutionalDocument: async (id: string, _adminUserId: string) => {
    const doc = await prisma.institutionalDocument.findUnique({
      where: { id },
      include: { uploadedBy: true },
    });

    if (!doc) {
      throw new Error('Documento institucional no encontrado.');
    }

    // 1. Actualizar estado a APPROVED
    const updated = await prisma.institutionalDocument.update({
      where: { id },
      data: { status: 'APPROVED' },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });

    // 2. Notificar al usuario que subió el documento
    try {
      await notificationService.createNotification(
        doc.uploadedById,
        'Documento Institucional Aprobado',
        `Su documento "${doc.title}" ha sido aprobado e indexado en la base de conocimiento institucional de la plataforma COCID.`,
        'REQUEST_APPROVED',
        doc.id
      );

      // Marcar las notificaciones del admin asociadas a este documento como leídas
      await prisma.notification.updateMany({
        where: {
          relatedId: doc.id,
          type: 'NEW_CHANGE_REQUEST',
        },
        data: { isRead: true },
      });
    } catch (notifErr) {
      console.error('Error al notificar aprobación:', notifErr);
    }

    // 3. Disparar indexación / vectorización hacia el microservicio en Python FastAPI
    let indexResult: any = null;
    try {
      let apiKey: string | undefined = undefined;
      let endpointUrl: string | undefined = undefined;
      try {
        const activeConfig = await configService.getActiveAiConfig();
        apiKey = activeConfig?.apiKey;
        endpointUrl = activeConfig?.endpointUrl || undefined;
      } catch {
        // En caso de no tener API key configurada, el microservicio usará fallback local
      }

      // Normalizar ruta absoluta del archivo en disco
      const relativePath = doc.fileUrl.startsWith('/') ? doc.fileUrl.slice(1) : doc.fileUrl;
      const absoluteFilePath = path.join(process.cwd(), relativePath);

      const pythonRes = await axios.post(`${AI_URL}/similarity/index-document`, {
        document_id: doc.id,
        title: doc.title,
        file_path: absoluteFilePath,
        api_key: apiKey,
        endpoint_url: endpointUrl,
      }, { timeout: 120000 });

      indexResult = pythonRes.data;
    } catch (pythonErr: any) {
      console.error('Aviso en indexación con FastAPI:', pythonErr?.response?.data || pythonErr?.message);
      indexResult = {
        status: 'WARNING',
        warning: `Documento aprobado en base de datos. Mensaje del motor de embeddings: ${pythonErr?.response?.data?.detail || pythonErr?.message}`,
      };
    }

    return {
      document: updated,
      indexing: indexResult,
    };
  },

  /**
   * Rechaza un documento institucional
   */
  rejectInstitutionalDocument: async (id: string, _adminUserId: string, reason?: string) => {
    const doc = await prisma.institutionalDocument.findUnique({
      where: { id },
    });

    if (!doc) {
      throw new Error('Documento institucional no encontrado.');
    }

    const updated = await prisma.institutionalDocument.update({
      where: { id },
      data: { status: 'REJECTED' },
      include: {
        uploadedBy: {
          select: {
            id: true,
            nombre: true,
            apellido: true,
            email: true,
            rol: true,
          },
        },
      },
    });

    // Notificar al usuario del rechazo
    try {
      const detail = reason ? ` Motivo: ${reason}` : '';
      await notificationService.createNotification(
        doc.uploadedById,
        'Documento Institucional No Aprobado',
        `Su documento propuesto "${doc.title}" no fue aprobado para la base de conocimiento institucional.${detail}`,
        'REQUEST_REJECTED',
        doc.id
      );

      // Marcar las notificaciones del admin asociadas a este documento como leídas
      await prisma.notification.updateMany({
        where: {
          relatedId: doc.id,
          type: 'NEW_CHANGE_REQUEST',
        },
        data: { isRead: true },
      });
    } catch (notifErr) {
      console.error('Error al notificar rechazo:', notifErr);
    }

    return updated;
  },

  /**
   * Elimina un documento institucional y purga sus fragmentos vectoriales de la base RAG
   */
  deleteInstitutionalDocument: async (id: string, _adminUserId: string) => {
    const doc = await prisma.institutionalDocument.findUnique({
      where: { id },
    });

    if (!doc) {
      throw new Error('Documento institucional no encontrado.');
    }

    // 1. Purgar vectores en el microservicio FastAPI
    try {
      await axios.delete(`${AI_URL}/similarity/document/${id}`, { timeout: 10000 });
    } catch (pyErr: any) {
      console.warn('Aviso al purgar vectores en FastAPI:', pyErr?.response?.data || pyErr?.message);
    }

    // 2. Eliminar archivo físico del disco si existe
    try {
      const relativePath = doc.fileUrl.startsWith('/') ? doc.fileUrl.slice(1) : doc.fileUrl;
      const absoluteFilePath = path.join(process.cwd(), relativePath);
      if (fs.existsSync(absoluteFilePath)) {
        fs.unlinkSync(absoluteFilePath);
      }
    } catch (fsErr) {
      console.warn('No se pudo borrar el archivo físico del documento institucional:', fsErr);
    }

    // 3. Eliminar registro de la base de datos
    await prisma.institutionalDocument.delete({
      where: { id },
    });

    return {
      id,
      title: doc.title,
      deleted: true,
    };
  },
};

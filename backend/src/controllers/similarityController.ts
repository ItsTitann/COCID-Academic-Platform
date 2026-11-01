import { Response, NextFunction } from 'express';
import fs from 'fs';
import { prisma } from '../prisma/client.js';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { similarityService } from '../services/similarityService.js';
import { historyRetentionService } from '../services/historyRetentionService.js';

/**
 * Validador de firma binaria (Magic Bytes) para asegurar que el archivo es verdaderamente un PDF legítimo.
 */
function verifyPdfMagicBytes(filePath: string): boolean {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buffer = Buffer.alloc(5);
    fs.readSync(fd, buffer, 0, 5, 0);
    fs.closeSync(fd);
    return buffer.toString('utf8', 0, 4) === '%PDF';
  } catch {
    return false;
  }
}

export const similarityController = {
  /**
   * Consulta la cuota diaria de análisis del usuario autenticado (máx. 10 escaneos/día)
   * GET /api/similarity/quota
   */
  getQuota: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const quota = await similarityService.getDailyQuota(userId);
      res.json({
        success: true,
        data: quota,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Carga de manuscrito (PDF, DOCX, TXT) con límite estricto de 2 MB y cuota diaria
   * POST /api/similarity/upload
   */
  upload: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ success: false, message: 'No se ha adjuntado ningún archivo válido.' });
        return;
      }

      // Validar límite de peso máximo: 2 MB
      const MAX_FILE_SIZE = 2 * 1024 * 1024;
      if (req.file.size > MAX_FILE_SIZE) {
        res.status(400).json({
          success: false,
          code: 'FILE_TOO_LARGE',
          message: 'El archivo excede el tamaño máximo permitido de 2 MB (máx. ~5,000 palabras / 15 páginas).',
        });
        return;
      }

      const report = await similarityService.uploadDocument(userId, {
        originalname: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      res.status(201).json({
        success: true,
        message: 'Documento cargado correctamente',
        data: report,
      });
    } catch (error: any) {
      if (error?.code === 'DAILY_QUOTA_EXCEEDED' || error?.statusCode === 429) {
        res.status(429).json({
          success: false,
          code: 'DAILY_QUOTA_EXCEEDED',
          message: error.message || 'Has alcanzado el límite máximo de 10 análisis diarios. Tu cuota se renovará automáticamente mañana.',
        });
        return;
      }
      next(error);
    }
  },

  /**
   * Inicia el análisis NLP del documento
   * POST /api/similarity/analyze/:id
   */
  analyze: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = typeof req.params.id === 'string' ? req.params.id : String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de reporte requerido.' });
        return;
      }

      const report = await similarityService.analyzeDocument(id, userId);

      res.json({
        success: true,
        message: 'Reporte generado',
        data: report,
      });
    } catch (error: any) {
      if (error?.code === 'DAILY_QUOTA_EXCEEDED' || error?.statusCode === 429) {
        res.status(429).json({
          success: false,
          code: 'DAILY_QUOTA_EXCEEDED',
          message: error.message || 'Has alcanzado el límite máximo de 10 análisis diarios. Tu cuota se renovará automáticamente mañana.',
        });
        return;
      }
      next(error);
    }
  },

  /**
   * Obtiene los resultados detallados del análisis
   * GET /api/similarity/result/:id
   */
  getResult: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = typeof req.params.id === 'string' ? req.params.id : String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de reporte requerido.' });
        return;
      }

      const report = await similarityService.getReportResult(id, userId);

      res.json({
        success: true,
        data: report,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Obtiene el listado de reportes del usuario
   * GET /api/similarity/reports
   */
  getReports: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const reports = await similarityService.getUserReports(userId);

      res.json({
        success: true,
        data: reports,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Elimina un reporte
   * DELETE /api/similarity/reports/:id
   */
  deleteReport: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = typeof req.params.id === 'string' ? req.params.id : String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de reporte requerido.' });
        return;
      }

      await similarityService.deleteReport(id, userId);

      res.json({
        success: true,
        message: 'Reporte eliminado exitosamente',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Obtiene los datos estructurados para la exportación y certificación del reporte de similitud
   * GET /api/similarity/reports/:id/export
   */
  exportReport: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id;
      const userRole = req.user?.rol;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = typeof req.params.id === 'string' ? req.params.id : String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de reporte requerido.' });
        return;
      }

      // Los administradores pueden exportar cualquier reporte; los demás usuarios solo los propios
      const report = userRole === 'ADMIN'
        ? await prisma.similarityReport.findUnique({
            where: { id },
            include: { user: { select: { id: true, nombre: true, apellido: true, email: true, rol: true } } },
          })
        : await prisma.similarityReport.findFirst({
            where: { id, userId },
            include: { user: { select: { id: true, nombre: true, apellido: true, email: true, rol: true } } },
          });

      if (!report) {
        res.status(404).json({ success: false, message: 'Reporte no encontrado o sin permisos.' });
        return;
      }

      const matchesData = (report.matchesData as any) || {};

      const exportPayload = {
        metadata: {
          institution: 'Plataforma Inteligente de Apoyo Académico COCID',
          documentTitle: report.documentTitle,
          reportId: report.id,
          generatedAt: new Date().toISOString(),
          analysisDate: report.createdAt,
          user: {
            fullName: `${report.user.nombre} ${report.user.apellido}`,
            email: report.user.email,
            role: report.user.rol,
          },
          status: report.status,
          totalWords: report.totalWords,
          totalPages: report.totalPages,
          fileType: report.fileType,
          originalFilename: report.filename,
        },
        metrics: {
          overallScore: report.overallScore,
          aiProbability: report.aiProbability,
          sourcesCount: report.sourcesCount,
          riskLevel: matchesData.summary?.riskLevel || (report.overallScore <= 15 ? 'BAJO' : report.overallScore <= 30 ? 'MODERADO' : 'ALTO'),
          interpretation: matchesData.summary?.interpretation || '',
          engineVersion: matchesData.summary?.engineVersion || 'COCID-NLP-v2.0',
        },
        sources: matchesData.sources || [],
        fragments: matchesData.fragments || [],
      };

      res.json({
        success: true,
        data: exportPayload,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Ejecuta manualmente la revisión de la política de retención TTL de 5 días (Solo ADMIN)
   * POST /api/similarity/retention/run
   */
  runRetentionCheck: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await historyRetentionService.runRetentionCheck();
      res.json({
        success: true,
        message: 'Revisión de retención de historial ejecutada correctamente',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  // ==============================================================
  // BASE DE CONOCIMIENTO INSTITUCIONAL (RAG)
  // ==============================================================

  /**
   * Carga de documento institucional para la base de conocimiento (status: PENDING)
   * POST /api/similarity/institutional
   */
  uploadInstitutional: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ success: false, message: 'No se ha adjuntado ningún archivo PDF institucional.' });
        return;
      }

      // Validación estricta de Magic Bytes (%PDF-)
      if (!verifyPdfMagicBytes(req.file.path)) {
        try {
          fs.unlinkSync(req.file.path);
        } catch {
          // Ignorar error de borrado
        }
        res.status(400).json({
          success: false,
          message: 'Validación de seguridad fallida: El archivo proporcionado no contiene la cabecera binaria legítima de un documento PDF (%PDF-).',
        });
        return;
      }

      const rawTitle = req.body.title || req.file.originalname.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      const doc = await similarityService.uploadInstitutionalDocument(userId, rawTitle, {
        originalname: req.file.originalname,
        filename: req.file.filename,
        path: req.file.path,
        mimetype: req.file.mimetype,
        size: req.file.size,
      });

      res.status(201).json({
        success: true,
        message: 'Documento institucional enviado correctamente para revisión y aprobación administrativa.',
        data: doc,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Listado de documentos institucionales pendientes de aprobación (Solo ADMIN)
   * GET /api/similarity/institutional/pending
   */
  getPendingInstitutional: async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const docs = await similarityService.getPendingInstitutionalDocuments();
      res.json({
        success: true,
        message: 'Documentos institucionales pendientes obtenidos exitosamente',
        data: docs,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Listado de todos los documentos institucionales
   * GET /api/similarity/institutional
   */
  getAllInstitutional: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const statusParam = req.query.status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined;
      const docs = await similarityService.getAllInstitutionalDocuments(statusParam);
      res.json({
        success: true,
        data: docs,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Obtiene un documento institucional por su ID
   * GET /api/similarity/institutional/:id
   */
  getInstitutionalById: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de documento requerido' });
        return;
      }

      const doc = await similarityService.getInstitutionalDocumentById(id);

      if (!doc) {
        res.status(404).json({ success: false, message: 'Documento institucional no encontrado' });
        return;
      }

      res.json({
        success: true,
        data: doc,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Aprobación de documento institucional y disparo de vectorización (Solo ADMIN)
   * PUT /api/similarity/institutional/:id/approve
   */
  approveInstitutional: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const adminUserId = req.user?.id;
      if (!adminUserId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de documento requerido' });
        return;
      }

      const result = await similarityService.approveInstitutionalDocument(id, adminUserId);
      res.json({
        success: true,
        message: 'Documento institucional aprobado e indexado en la base de conocimiento.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Rechazo de documento institucional (Solo ADMIN)
   * PUT /api/similarity/institutional/:id/reject
   */
  rejectInstitutional: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const adminUserId = req.user?.id;
      if (!adminUserId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = String(req.params.id);
      const { reason } = req.body;
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de documento requerido' });
        return;
      }

      const result = await similarityService.rejectInstitutionalDocument(id, adminUserId, reason);
      res.json({
        success: true,
        message: 'Documento institucional rechazado.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * Elimina un documento institucional y purga sus vectores (Solo ADMIN)
   * DELETE /api/similarity/institutional/:id
   */
  deleteInstitutional: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const adminUserId = req.user?.id;
      if (!adminUserId) {
        res.status(401).json({ success: false, message: 'Usuario no autenticado' });
        return;
      }

      const id = String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de documento requerido' });
        return;
      }

      const result = await similarityService.deleteInstitutionalDocument(id, adminUserId);
      res.json({
        success: true,
        message: 'Documento institucional eliminado y purgado del acervo.',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  },
};

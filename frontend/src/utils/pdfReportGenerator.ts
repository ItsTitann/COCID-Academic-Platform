import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { SimilarityReport, MatchSource } from '../types/similarity.types';

export interface GeneratePdfOptions {
  report: SimilarityReport;
  userFullName?: string;
  userEmail?: string;
}

export function generateSimilarityPdf({
  report,
  userFullName = 'Investigador / Usuario COCID',
  userEmail = '',
}: GeneratePdfOptions): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const matchesData = (report.matchesData as any) || {};

  // 1. Extracción resiliente de fuentes
  const rawSources: any[] =
    matchesData.sources ||
    (report as any).sources ||
    (report as any).matches ||
    [];

  const sources: MatchSource[] = rawSources.map((s: any, idx: number) => ({
    id: s.id || s.source_id || `src-${idx + 1}`,
    name: s.name || s.source_title || 'Repositorio Institucional',
    type: s.type || 'Repositorio Institucional',
    similarity: Number(s.similarity ?? s.similarity_percentage ?? 0),
    matchedPassagesCount: Number(s.matchedPassagesCount ?? s.matched_fragments?.length ?? s.fragments?.length ?? 0),
    categoryColor: s.categoryColor || '#2563EB',
  }));

  // 2. Extracción resiliente de pasajes y fragmentos (matchesData.fragments, report.fragments, report.passages, report.matches)
  let fragments: any[] = [];
  if (Array.isArray(matchesData.fragments) && matchesData.fragments.length > 0) {
    fragments = matchesData.fragments;
  } else if (Array.isArray((report as any).fragments) && (report as any).fragments.length > 0) {
    fragments = (report as any).fragments;
  } else if (Array.isArray((report as any).passages) && (report as any).passages.length > 0) {
    fragments = (report as any).passages;
  } else if (Array.isArray((report as any).matches) && (report as any).matches.length > 0) {
    fragments = (report as any).matches.flatMap((m: any) =>
      (m.matched_fragments || m.fragments || []).map((f: any) => ({
        ...f,
        sourceName: f.sourceName || m.source_title || m.name || 'Repositorio Institucional',
      }))
    );
  } else if (Array.isArray(matchesData.sources) && matchesData.sources.length > 0) {
    fragments = matchesData.sources.flatMap((s: any) =>
      (s.matched_fragments || s.fragments || []).map((f: any) => ({
        ...f,
        sourceName: f.sourceName || s.name || s.source_title || 'Repositorio Institucional',
      }))
    );
  }

  const overallScore = report.overallScore || 0;
  const aiProbability = report.aiProbability || 0;

  const riskLabel = overallScore <= 15 ? 'BAJO' : overallScore <= 30 ? 'MODERADO' : 'ALTO';
  const aiLabel = aiProbability < 15 ? 'MÍNIMA' : aiProbability < 40 ? 'MODERADA' : 'ELEVADA';

  // Helper para dibujar encabezado institucional en cada página (sin folio)
  const drawHeader = () => {
    // Franja azul oscura institucional
    doc.setFillColor(11, 31, 58); // #0B1F3A
    doc.rect(0, 0, pageWidth, 22, 'F');

    // Línea de acento azul brillante
    doc.setFillColor(37, 99, 235); // #2563EB
    doc.rect(0, 22, pageWidth, 1.8, 'F');

    // Texto de cabecera
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('COCID — PLATAFORMA INTELIGENTE DE APOYO ACADÉMICO', margin, 10);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(203, 213, 225); // Slate 300
    doc.text(
      'DIRECCIÓN DE ASUNTOS ACADÉMICOS • INFORME OFICIAL DE SIMILITUD SEMÁNTICA E INTEGRIDAD CIENTÍFICA',
      margin,
      17
    );

    // Indicador institucional a la derecha (sin folio)
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(191, 219, 254); // Blue 200
    doc.text('AUDITORÍA NLP', pageWidth - margin, 14, { align: 'right' });
  };

  // Helper para pie de página en todas las páginas (sin folio)
  const drawFooters = () => {
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240); // Slate 200
      doc.setLineWidth(0.5);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139); // Slate 500
      doc.text(
        'Plataforma COCID • Informe Certificado de Similitud Semántica e Integridad Científica',
        margin,
        pageHeight - 7
      );

      doc.text(
        `Página ${i} de ${totalPages}`,
        pageWidth - margin,
        pageHeight - 7,
        { align: 'right' }
      );
    }
  };

  // =========================================================================
  // PÁGINA 1: PORTADA Y DATOS GENERALES
  // =========================================================================
  drawHeader();

  let currentY = 30;

  // 1. Tarjeta de Metadatos Generales
  doc.setFillColor(248, 250, 252); // Slate 50
  doc.setDrawColor(203, 213, 225); // Slate 300
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, currentY, contentWidth, 38, 2, 2, 'FD');

  doc.setTextColor(11, 31, 58);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  const docTitle = doc.splitTextToSize(report.documentTitle, contentWidth - 10);
  doc.text(docTitle, margin + 5, currentY + 7);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);

  const col1X = margin + 5;
  const col2X = margin + (contentWidth / 2) + 5;

  const createdDate = new Date(report.createdAt);
  const formattedDate = createdDate.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  doc.text(`Fecha de dictamen: ${formattedDate}`, col1X, currentY + 18);
  doc.text(`Usuario: ${userFullName} ${userEmail ? `(${userEmail})` : ''}`, col1X, currentY + 24);
  doc.text(`Archivo analizado: ${report.filename || 'Documento adjunto'}`, col1X, currentY + 30);

  doc.text(`Extensión: ${report.totalWords.toLocaleString()} palabras`, col2X, currentY + 18);
  doc.text(`Páginas procesadas: ${report.totalPages} página(s)`, col2X, currentY + 24);
  doc.text('Estado del análisis: COMPLETADO Y ARBITRADO', col2X, currentY + 30);

  currentY += 44;

  // 2. Tarjetas KPI de Métricas Principales (Similitud, Asistencia IA, Fuentes)
  const cardWidth = (contentWidth - 8) / 3;
  const cardHeight = 24;

  // Tarjeta 1: Similitud Total
  doc.setFillColor(239, 246, 255); // Blue 50
  doc.setDrawColor(37, 99, 235);   // Blue 600
  doc.setLineWidth(0.6);
  doc.roundedRect(margin, currentY, cardWidth, cardHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(30, 64, 175); // Blue 800
  doc.text('SIMILITUD TOTAL', margin + 4, currentY + 6);

  doc.setFontSize(15);
  doc.text(`${overallScore.toFixed(1)}%`, margin + 4, currentY + 15);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nivel de riesgo: ${riskLabel}`, margin + 4, currentY + 20);

  // Tarjeta 2: Asistencia IA
  const card2X = margin + cardWidth + 4;
  doc.setFillColor(236, 253, 245); // Emerald 50
  doc.setDrawColor(16, 185, 129);  // Emerald 500
  doc.roundedRect(card2X, currentY, cardWidth, cardHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(6, 95, 70); // Emerald 800
  doc.text('ASISTENCIA POR IA', card2X + 4, currentY + 6);

  doc.setFontSize(15);
  doc.text(`${aiProbability.toFixed(1)}%`, card2X + 4, currentY + 15);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`Probabilidad: ${aiLabel}`, card2X + 4, currentY + 20);

  // Tarjeta 3: Fuentes Cotejadas
  const card3X = margin + (cardWidth * 2) + 8;
  doc.setFillColor(254, 243, 199); // Amber 50
  doc.setDrawColor(212, 175, 55);  // Gold / Amber 500
  doc.roundedRect(card3X, currentY, cardWidth, cardHeight, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(146, 64, 14); // Amber 800
  doc.text('FUENTES COINCIDENTES', card3X + 4, currentY + 6);

  doc.setFontSize(15);
  doc.text(`${sources.length}`, card3X + 4, currentY + 15);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.text(`${fragments.length} pasajes contrastados`, card3X + 4, currentY + 20);

  currentY += cardHeight + 8;

  // 3. Dictamen y Resumen Ejecutivo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 31, 58);
  doc.text('1. DICTAMEN TÉCNICO Y EVALUACIÓN SEMÁNTICA', margin, currentY);

  currentY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);

  const interpretation = matchesData?.summary?.interpretation ||
    `El manuscrito ha sido procesado mediante el microservicio NLP de COCID. Se registraron ${sources.length} fuentes coincidentes y un índice de similitud global del ${overallScore.toFixed(1)}%. La probabilidad de asistencia por inteligencia artificial fue evaluada en ${aiProbability.toFixed(1)}%.`;

  const interpretationLines = doc.splitTextToSize(interpretation, contentWidth);
  doc.text(interpretationLines, margin, currentY);

  currentY += (interpretationLines.length * 4) + 6;

  // 4. Tabla de Fuentes Coincidentes
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 31, 58);
  doc.text('2. FUENTES COINCIDENTES ENCONTRADAS', margin, currentY);

  currentY += 3;

  const tableRows = sources.map((src, idx) => [
    `${idx + 1}`,
    src.name,
    src.type || 'Repositorio Institucional',
    `${src.similarity.toFixed(1)}%`,
    `${src.matchedPassagesCount || 0}`,
  ]);

  if (tableRows.length === 0) {
    tableRows.push(['-', 'No se detectaron coincidencias significativas en el acervo', '-', '0.0%', '0']);
  }

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Nombre de la Fuente / Repositorio', 'Tipo de Repositorio', '% Similitud', 'Pasajes']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: [11, 31, 58],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left',
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
      cellPadding: 2,
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 46 },
      3: { cellWidth: 22, halign: 'center', fontStyle: 'bold' },
      4: { cellWidth: 18, halign: 'center' },
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    margin: { left: margin, right: margin, top: 28, bottom: 18 },
    pageBreak: 'auto',
    didDrawPage: () => {
      drawHeader();
    },
  });

  // =========================================================================
  // SECCIÓN 3: DESGLOSE PORMENORIZADO DE PASAJES CONTRASTADOS
  // =========================================================================
  const finalTableY = (doc as any).lastAutoTable?.finalY || currentY + 30;

  // Si queda menos de 70mm en la página actual, agregar salto de página limpio
  let passageStartY = finalTableY + 10;
  if (passageStartY > pageHeight - 65) {
    doc.addPage();
    drawHeader();
    passageStartY = 30;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(11, 31, 58);
  doc.text('3. DESGLOSE PORMENORIZADO DE PASAJES CONTRASTADOS', margin, passageStartY);

  passageStartY += 4;

  if (fragments.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('No se identificaron pasajes específicos con coincidencia textual directa en el acervo.', margin, passageStartY + 4);
  } else {
    // Construcción de filas estructuradas para autoTable con celdas diferenciadas
    const passageTableRows: any[] = [];

    fragments.forEach((frag, idx) => {
      const originalText = frag.originalText || frag.original_text || frag.text || '(Sin texto original disponible)';
      const matchedText = frag.matchedText || frag.matched_text || frag.source_text || frag.reference_text || '(Sin texto contrastado disponible)';
      const score = Number(frag.similarityScore ?? frag.similarity_score ?? frag.score ?? frag.similarity ?? 0);
      const pageNum = frag.pageNumber || frag.page_number || frag.page || 1;
      const rawType = (frag.type || frag.fragment_type || '').toUpperCase();
      const sourceName = frag.sourceName || frag.source_title || frag.source || 'Repositorio Institucional';

      const isAI = rawType === 'AI_GENERATED' || rawType.includes('AI') || rawType.includes('IA');
      const isParaphrase = rawType === 'PARAPHRASE' || rawType.includes('PARAFRASIS') || (!isAI && score < 75);

      const typeLabel = isAI
        ? 'CONTENIDO ASISTIDO POR IA'
        : isParaphrase
        ? 'PARÁFRASIS RELEVANTE'
        : 'COINCIDENCIA DIRECTA';

      const labelReferencia = isAI
        ? 'PATRÓN ESTILOMÉTRICO / SINTÉTICO:'
        : 'TEXTO EN LA FUENTE REFERENCIADA:';

      // Esquema de colores cromáticos para la cabecera del pasaje
      const headerBg = isAI
        ? [236, 253, 245]  // Emerald 50
        : isParaphrase
        ? [254, 243, 199]  // Amber 50
        : [239, 246, 255]; // Blue 50

      const headerText = isAI
        ? [6, 95, 70]     // Emerald 800
        : isParaphrase
        ? [146, 64, 14]   // Amber 800
        : [30, 64, 175];  // Blue 800

      const headerBorder = isAI
        ? [16, 185, 129]  // Emerald 500
        : isParaphrase
        ? [212, 175, 55]  // Gold / Amber 500
        : [37, 99, 235];  // Blue 600

      // Fila 1: Encabezado del Pasaje (Tipo, %, Página y Fuente)
      passageTableRows.push([
        {
          content: `PASAJE #${idx + 1}  •  ${typeLabel}  •  COINCIDENCIA: ${score.toFixed(1)}%  •  PÁGINA ${pageNum}\nFuente identificada: ${sourceName}`,
          styles: {
            fillColor: headerBg,
            textColor: headerText,
            fontStyle: 'bold',
            fontSize: 7.5,
            cellPadding: [2.5, 4, 2.5, 4],
            lineColor: headerBorder,
            lineWidth: 0.4,
          },
        },
      ]);

      // Fila 2: Cuadro diferenciado "TEXTO EN TU DOCUMENTO"
      passageTableRows.push([
        {
          content: `TEXTO EN TU DOCUMENTO (PÁG. ${pageNum}):\n"${originalText.trim()}"`,
          styles: {
            fillColor: [255, 255, 255],
            textColor: [15, 23, 42],
            fontSize: 7.5,
            fontStyle: 'normal',
            cellPadding: [3, 4, 3, 4],
            lineColor: [203, 213, 225], // Slate 300
            lineWidth: 0.3,
          },
        },
      ]);

      // Fila 3: Cuadro diferenciado "TEXTO EN LA FUENTE REFERENCIADA"
      passageTableRows.push([
        {
          content: `${labelReferencia}\n"${matchedText.trim()}"`,
          styles: {
            fillColor: [248, 250, 252], // Slate 50
            textColor: [51, 65, 85],   // Slate 700
            fontSize: 7.5,
            fontStyle: 'normal',
            cellPadding: [3, 4, 3, 4],
            lineColor: [203, 213, 225], // Slate 300
            lineWidth: 0.3,
          },
        },
      ]);

      // Fila 4: Separador visual entre bloques de pasajes
      if (idx < fragments.length - 1) {
        passageTableRows.push([
          {
            content: '',
            styles: {
              fillColor: [255, 255, 255],
              cellPadding: 1.5,
              lineWidth: 0,
              lineColor: [255, 255, 255],
            },
          },
        ]);
      }
    });

    autoTable(doc, {
      startY: passageStartY,
      body: passageTableRows,
      theme: 'plain',
      styles: {
        overflow: 'linebreak',
        cellPadding: 0,
      },
      columnStyles: {
        0: { cellWidth: contentWidth },
      },
      margin: { left: margin, right: margin, top: 28, bottom: 18 },
      pageBreak: 'auto',
      didDrawPage: () => {
        drawHeader();
      },
    });
  }

  // Dibujar numeración de páginas y pies de página (sin folio)
  drawFooters();

  // Descarga automática del archivo PDF (sin folio)
  const cleanTitle = report.documentTitle.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 35);
  const fileName = `Reporte_Similitud_COCID_${cleanTitle}.pdf`;
  doc.save(fileName);
}

import cron from 'node-cron';
import path from 'path';
import fs from 'fs';
import { prisma } from '../prisma/client.js';
import { notificationService } from './notificationService.js';

export interface RetentionCheckResult {
  notifiedCount: number;
  deletedCount: number;
  checkedAt: string;
}

export const historyRetentionService = {
  /**
   * Ejecuta la revisión de la política de expiración de historial (TTL 5 días):
   * 1. Notifica a usuarios cuyos reportes cumplan 4 días (24 horas antes de expirar).
   * 2. Elimina de la BD y del disco los reportes que cumplan 5 o más días.
   */
  runRetentionCheck: async (): Promise<RetentionCheckResult> => {
    const now = new Date();
    const fourDaysAgo = new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000);
    const fiveDaysAgo = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

    let notifiedCount = 0;
    let deletedCount = 0;

    // =========================================================================
    // FASE 1: NOTIFICACIÓN DE PRE-EXPIRACIÓN (DÍA 4: CREADOS HACE 4-5 DÍAS)
    // =========================================================================
    const expiringSoonReports = await prisma.similarityReport.findMany({
      where: {
        createdAt: {
          lte: fourDaysAgo,
          gt: fiveDaysAgo,
        },
      },
      select: {
        id: true,
        documentTitle: true,
        userId: true,
        createdAt: true,
      },
    });

    for (const report of expiringSoonReports) {
      // Verificar si ya se envió la notificación previa para este reporte
      const existingAlert = await prisma.notification.findFirst({
        where: {
          userId: report.userId,
          relatedId: report.id,
          title: { contains: 'Aviso de Expiración' },
        },
      });

      if (!existingAlert) {
        const expirationDate = new Date(report.createdAt.getTime() + 5 * 24 * 60 * 60 * 1000);
        await notificationService.createNotification(
          report.userId,
          '⚠️ Aviso de Expiración de Historial (24 horas)',
          `El reporte de similitud académica del documento "${report.documentTitle}" cumple 4 días de antigüedad y será eliminado definitivamente en 24 horas para optimizar el almacenamiento institucional (TTL de 5 días). Le recomendamos descargar su reporte en PDF si desea conservarlo.`,
          'SYSTEM_ALERT',
          report.id,
          expirationDate
        );
        notifiedCount++;
      }
    }

    // =========================================================================
    // FASE 2: PURGA DEFINITIVA DE REPORTES EXPIRADOS (DÍA 5: >= 5 DÍAS)
    // =========================================================================
    const expiredReports = await prisma.similarityReport.findMany({
      where: {
        createdAt: {
          lte: fiveDaysAgo,
        },
      },
      select: {
        id: true,
        documentTitle: true,
        filename: true,
        userId: true,
      },
    });

    const uploadDir = path.join(process.cwd(), 'uploads', 'documents');

    for (const report of expiredReports) {
      // 1. Eliminar archivo físico de almacenamiento si existe
      if (report.filename) {
        const filePath = path.join(uploadDir, report.filename);
        if (fs.existsSync(filePath)) {
          try {
            fs.unlinkSync(filePath);
          } catch (fileErr) {
            console.error(`[HistoryRetention] Error al eliminar archivo físico (${report.filename}):`, fileErr);
          }
        }
      }

      // 2. Limpiar notificaciones asociadas al reporte expirado
      try {
        await prisma.notification.deleteMany({
          where: { relatedId: report.id },
        });
      } catch (notifErr) {
        console.error(`[HistoryRetention] Error al limpiar notificaciones del reporte ${report.id}:`, notifErr);
      }

      // 3. Eliminar registro del reporte en base de datos
      try {
        await prisma.similarityReport.delete({
          where: { id: report.id },
        });
        deletedCount++;

        // 4. Registrar en bitácora de auditoría permanente
        await prisma.auditLog.create({
          data: {
            action: 'TTL_EXPIRED_DELETION',
            module: 'SIMILARITY',
            targetUserId: report.userId,
            entityType: 'SimilarityReport',
            entityId: report.id,
            description: `Reporte de similitud "${report.documentTitle}" (ID: ${report.id}) eliminado automáticamente al cumplir la política institucional de retención de 5 días.`,
          },
        });
      } catch (dbErr) {
        console.error(`[HistoryRetention] Error al purgar reporte ${report.id} de la BD:`, dbErr);
      }
    }

    return {
      notifiedCount,
      deletedCount,
      checkedAt: now.toISOString(),
    };
  },

  /**
   * Inicializa la tarea programada (Cron Job) en Node.js que corre diariamente.
   */
  initRetentionCron: () => {
    // Ejecuta todos los días a medianoche (00:00)
    cron.schedule('0 0 * * *', async () => {
      console.log('[HistoryRetention] 🕒 Iniciando revisión diaria de retención y TTL de historiales...');
      try {
        const result = await historyRetentionService.runRetentionCheck();
        console.log(
          `[HistoryRetention] ✅ Revisión completada. Notificaciones enviadas: ${result.notifiedCount}, Reportes purgados: ${result.deletedCount}`
        );
      } catch (error) {
        console.error('[HistoryRetention] ❌ Error en la ejecución de retención diaria:', error);
      }
    });

    // Verificación inicial 5 segundos después de que el servidor arranca
    setTimeout(async () => {
      try {
        console.log('[HistoryRetention] 🚀 Ejecutando verificación de arranque de retención de historiales...');
        const result = await historyRetentionService.runRetentionCheck();
        console.log(
          `[HistoryRetention] Verificación de arranque completada. Notificados: ${result.notifiedCount}, Purgados: ${result.deletedCount}`
        );
      } catch (error) {
        console.error('[HistoryRetention] Error en verificación de arranque:', error);
      }
    }, 5000);
  },
};

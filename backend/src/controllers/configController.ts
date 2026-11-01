import type { Response, NextFunction } from 'express';
import type { AuthRequest } from '../middleware/authMiddleware.js';
import { configService } from '../services/configService.js';
import axios from 'axios';

export const configController = {
  /**
   * GET /api/config/ai
   * Listar todas las configuraciones de IA y sus métricas de consumo
   */
  getAll: async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const configs = await configService.getAllConfigs();

      // Enriquecer con cálculo de porcentaje y llave enmascarada
      const enriched = configs.map((c) => {
        const usagePercentage = c.tokenLimit > 0 ? Number(((c.tokenUsage / c.tokenLimit) * 100).toFixed(2)) : 0;
        const maskedKey = c.apiKey.length > 8 
          ? `${c.apiKey.substring(0, 6)}...${c.apiKey.substring(c.apiKey.length - 4)}` 
          : '••••••••';

        return {
          ...c,
          usagePercentage,
          maskedKey,
        };
      });

      res.status(200).json({
        success: true,
        message: 'Configuraciones de IA obtenidas exitosamente',
        data: enriched,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/config/ai
   * Agregar una nueva configuración / API Key
   */
  create: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { providerName, modelName, apiKey, endpointUrl, tokenLimit, isActive } = req.body;

      if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
        res.status(400).json({
          success: false,
          message: 'La API Key es obligatoria',
        });
        return;
      }

      const newConfig = await configService.createConfig({
        providerName: providerName || 'Gemini',
        modelName: modelName || 'gemini-1.5-flash',
        apiKey: apiKey.trim(),
        endpointUrl: endpointUrl?.trim() || undefined,
        tokenLimit: Number(tokenLimit) || 1000000,
        isActive: Boolean(isActive),
      });

      res.status(201).json({
        success: true,
        message: 'Configuración de IA creada exitosamente',
        data: newConfig,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/config/ai/:id/active
   * Establecer una API Key como activa o desactivarla
   */
  setActive: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const { isActive } = req.body;

      if (!id) {
        res.status(400).json({ success: false, message: 'ID de configuración requerido' });
        return;
      }

      const shouldActivate = isActive !== undefined ? Boolean(isActive) : true;
      const updated = await configService.setActiveConfig(id, shouldActivate);

      res.status(200).json({
        success: true,
        message: shouldActivate 
          ? 'Proveedor de IA establecido como ACTIVO' 
          : 'Proveedor de IA desactivado',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * PUT /api/config/ai/:id
   * Actualizar parámetros, límites o API Key
   */
  update: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const { providerName, modelName, apiKey, endpointUrl, tokenLimit, tokenUsage, isActive } = req.body;

      if (!id) {
        res.status(400).json({ success: false, message: 'ID de configuración requerido' });
        return;
      }

      const updated = await configService.updateConfig(id, {
        providerName,
        modelName,
        apiKey,
        endpointUrl: endpointUrl !== undefined ? endpointUrl : undefined,
        tokenLimit: tokenLimit !== undefined ? Number(tokenLimit) : undefined,
        tokenUsage: tokenUsage !== undefined ? Number(tokenUsage) : undefined,
        isActive: isActive !== undefined ? Boolean(isActive) : undefined,
      });

      res.status(200).json({
        success: true,
        message: 'Configuración actualizada exitosamente',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * DELETE /api/config/ai/:id
   * Eliminar una configuración
   */
  delete: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      if (!id) {
        res.status(400).json({ success: false, message: 'ID de configuración requerido' });
        return;
      }

      await configService.deleteConfig(id);

      res.status(200).json({
        success: true,
        message: 'Configuración eliminada exitosamente',
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/config/ai/:id/reset-usage
   * Reiniciar contador de consumo a cero
   */
  resetUsage: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = String(req.params.id);
      const updated = await configService.resetUsage(id);

      res.status(200).json({
        success: true,
        message: 'Consumo de tokens reiniciado a 0',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  },

  /**
   * POST /api/config/ai/test o POST /api/config/ai/:id/test
   * Validar conectividad de credenciales contra el Adaptador Universal de IA
   */
  testConnection: async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const id = req.params.id ? String(req.params.id) : null;
      let provider = req.body.providerName || req.body.provider;
      let apiKey = req.body.apiKey;
      let model = req.body.modelName || req.body.model;
      let endpointUrl = req.body.endpointUrl;

      // Si se especificó un ID de configuración existente
      if (id) {
        const configs = await configService.getAllConfigs();
        const target = configs.find(c => c.id === id);
        if (!target) {
          res.status(404).json({ success: false, message: 'Configuración no encontrada' });
          return;
        }
        provider = provider || target.providerName;
        apiKey = apiKey || target.apiKey;
        model = model || target.modelName;
        endpointUrl = endpointUrl !== undefined ? endpointUrl : target.endpointUrl;
      }

      if (!apiKey || !apiKey.trim()) {
        res.status(400).json({
          success: false,
          message: 'Debe ingresar una API Key válida para probar la conexión.',
        });
        return;
      }

      // Probar conexión a través del Adaptador Universal en Python FastAPI
      try {
        const testResult = await configService.testProviderConnection({
          provider: provider || 'Gemini',
          apiKey: apiKey.trim(),
          model: model || undefined,
          endpointUrl: endpointUrl ? endpointUrl.trim() : undefined,
        });

        // Si fue una prueba de una llave ya guardada y resultó exitosa, actualizar lastChecked
        if (id && testResult.success) {
          await configService.updateConfig(id, {});
        }

        res.status(testResult.success ? 200 : 400).json({
          success: testResult.success,
          message: testResult.message,
          provider: testResult.provider,
          model: testResult.model,
          latencyMs: testResult.latency_ms,
          details: testResult.details,
        });
      } catch (adapterErr: any) {
        const detail = adapterErr.response?.data?.detail || adapterErr.message || 'Error de comunicación con el motor de IA';
        res.status(502).json({
          success: false,
          message: `Fallo al verificar proveedor con el microservicio: ${detail}`,
        });
      }
    } catch (error) {
      next(error);
    }
  },
};

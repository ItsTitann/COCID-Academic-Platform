import { apiClient } from './api/apiClient';
import type { ApiResponse } from '../types/api.types';

export interface AiConfiguration {
  id: string;
  providerName: string;
  modelName: string;
  apiKey: string;
  endpointUrl?: string;
  maskedKey: string;
  isActive: boolean;
  tokenUsage: number;
  tokenLimit: number;
  usagePercentage: number;
  lastChecked?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAiConfigInput {
  providerName: string;
  modelName?: string;
  apiKey: string;
  endpointUrl?: string;
  tokenLimit: number;
  isActive?: boolean;
}

export interface UpdateAiConfigInput {
  providerName?: string;
  modelName?: string;
  apiKey?: string;
  endpointUrl?: string;
  tokenLimit?: number;
  tokenUsage?: number;
  isActive?: boolean;
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
  provider: string;
  model: string;
  latencyMs?: number;
  details?: any;
}

export const configService = {
  /**
   * Obtiene la lista de configuraciones de IA y su consumo actual
   * GET /api/config/ai
   */
  getAiConfigs: async (): Promise<ApiResponse<AiConfiguration[]>> => {
    return apiClient.get('/config/ai');
  },

  /**
   * Registra una nueva API Key de proveedor de IA
   * POST /api/config/ai
   */
  createAiConfig: async (data: CreateAiConfigInput): Promise<ApiResponse<AiConfiguration>> => {
    return apiClient.post('/config/ai', data);
  },

  /**
   * Activa o desactiva una API Key
   * PUT /api/config/ai/:id/active
   */
  setActiveAiConfig: async (id: string, isActive: boolean): Promise<ApiResponse<AiConfiguration>> => {
    return apiClient.put(`/config/ai/${id}/active`, { isActive });
  },

  /**
   * Actualiza parámetros de la configuración
   * PUT /api/config/ai/:id
   */
  updateAiConfig: async (id: string, data: UpdateAiConfigInput): Promise<ApiResponse<AiConfiguration>> => {
    return apiClient.put(`/config/ai/${id}`, data);
  },

  /**
   * Elimina una configuración
   * DELETE /api/config/ai/:id
   */
  deleteAiConfig: async (id: string): Promise<ApiResponse<null>> => {
    return apiClient.delete(`/config/ai/${id}`);
  },

  /**
   * Reinicia el conteo de tokens consumidos a 0
   * POST /api/config/ai/:id/reset-usage
   */
  resetUsage: async (id: string): Promise<ApiResponse<AiConfiguration>> => {
    return apiClient.post(`/config/ai/${id}/reset-usage`);
  },

  /**
   * Prueba conectividad directa contra el Adaptador Universal de IA
   * Soporta validar por ID existente o validar credenciales en borrador antes de guardar
   */
  testConnection: async (
    target: string | { providerName: string; apiKey: string; modelName?: string; endpointUrl?: string }
  ): Promise<ApiResponse<TestConnectionResult>> => {
    if (typeof target === 'string') {
      return apiClient.post(`/config/ai/${target}/test`);
    }
    return apiClient.post('/config/ai/test', target);
  },
};

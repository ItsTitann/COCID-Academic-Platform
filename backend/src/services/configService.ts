import axios from 'axios';
import { prisma } from '../prisma/client.js';

export interface CreateAiConfigDTO {
  providerName: string;
  modelName?: string;
  apiKey: string;
  endpointUrl?: string;
  tokenLimit: number;
  isActive?: boolean;
}

export interface UpdateAiConfigDTO {
  providerName?: string;
  modelName?: string;
  apiKey?: string;
  endpointUrl?: string;
  tokenLimit?: number;
  tokenUsage?: number;
  isActive?: boolean;
}

export const configService = {
  /**
   * Obtiene todas las configuraciones de IA con información de consumo
   */
  getAllConfigs: async () => {
    return prisma.aiConfiguration.findMany({
      orderBy: [
        { isActive: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  },

  /**
   * Obtiene la configuración de IA actualmente activa.
   * Valida estrictamente que exista y que no haya sobrepasado su límite de cuota.
   */
  getActiveAiConfig: async () => {
    const config = await prisma.aiConfiguration.findFirst({
      where: { isActive: true },
    });

    if (!config) {
      throw new Error('No se encontró ninguna API Key de Inteligencia Artificial activa en el sistema. Configure una en /configuracion.');
    }

    if (config.tokenUsage >= config.tokenLimit) {
      throw new Error(`Límite de cuota excedido para el proveedor ${config.providerName}. Consumo actual: ${config.tokenUsage.toLocaleString()} / ${config.tokenLimit.toLocaleString()} tokens.`);
    }

    return config;
  },

  /**
   * Registra una nueva clave de API
   */
  createConfig: async (data: CreateAiConfigDTO) => {
    const { providerName, modelName = 'gemini-1.5-flash', apiKey, endpointUrl, tokenLimit, isActive = false } = data;

    if (!apiKey || !apiKey.trim()) {
      throw new Error('La API Key es obligatoria.');
    }

    if (!tokenLimit || tokenLimit <= 0) {
      throw new Error('Debe especificar un límite de tokens válido mayor a 0.');
    }

    // Si se marca como activa, desactivamos las demás para evitar conflictos
    if (isActive) {
      await prisma.aiConfiguration.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    return prisma.aiConfiguration.create({
      data: {
        providerName: providerName.trim() || 'Gemini',
        modelName: modelName.trim(),
        apiKey: apiKey.trim(),
        endpointUrl: endpointUrl?.trim() || null,
        tokenLimit: Number(tokenLimit),
        tokenUsage: 0,
        isActive: Boolean(isActive),
        lastChecked: new Date(),
      },
    });
  },

  /**
   * Activa o desactiva una API Key específica
   */
  setActiveConfig: async (id: string, isActive: boolean) => {
    const target = await prisma.aiConfiguration.findUnique({
      where: { id },
    });

    if (!target) {
      throw new Error('Configuración de IA no encontrada.');
    }

    if (isActive) {
      // Desactivar todas las demás y activar la seleccionada
      await prisma.$transaction([
        prisma.aiConfiguration.updateMany({
          where: { id: { not: id }, isActive: true },
          data: { isActive: false },
        }),
        prisma.aiConfiguration.update({
          where: { id },
          data: { isActive: true, lastChecked: new Date() },
        }),
      ]);
    } else {
      await prisma.aiConfiguration.update({
        where: { id },
        data: { isActive: false, lastChecked: new Date() },
      });
    }

    return prisma.aiConfiguration.findUnique({
      where: { id },
    });
  },

  /**
   * Actualiza los parámetros o llave de una configuración
   */
  updateConfig: async (id: string, data: UpdateAiConfigDTO) => {
    const target = await prisma.aiConfiguration.findUnique({
      where: { id },
    });

    if (!target) {
      throw new Error('Configuración de IA no encontrada.');
    }

    if (data.isActive) {
      await prisma.aiConfiguration.updateMany({
        where: { id: { not: id }, isActive: true },
        data: { isActive: false },
      });
    }

    return prisma.aiConfiguration.update({
      where: { id },
      data: {
        providerName: data.providerName?.trim() || target.providerName,
        modelName: data.modelName?.trim() || target.modelName,
        apiKey: data.apiKey?.trim() || target.apiKey,
        endpointUrl: data.endpointUrl !== undefined ? (data.endpointUrl?.trim() || null) : target.endpointUrl,
        tokenLimit: data.tokenLimit !== undefined ? Number(data.tokenLimit) : target.tokenLimit,
        tokenUsage: data.tokenUsage !== undefined ? Number(data.tokenUsage) : target.tokenUsage,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : target.isActive,
        lastChecked: new Date(),
      },
    });
  },

  /**
   * Valida la conexión en tiempo real con el proveedor de IA utilizando el microservicio
   */
  testProviderConnection: async (data: {
    provider: string;
    apiKey: string;
    model?: string;
    endpointUrl?: string;
  }) => {
    const AI_URL = process.env.AI_SERVICES_URL || 'http://localhost:8000/api/v1';
    const response = await axios.post(`${AI_URL}/similarity/test-provider`, {
      provider: data.provider,
      api_key: data.apiKey,
      model: data.model,
      endpoint_url: data.endpointUrl,
    }, { timeout: 15000 });
    return response.data;
  },

  /**
   * Elimina una configuración de IA
   */
  deleteConfig: async (id: string) => {
    const target = await prisma.aiConfiguration.findUnique({
      where: { id },
    });

    if (!target) {
      throw new Error('Configuración de IA no encontrada.');
    }

    return prisma.aiConfiguration.delete({
      where: { id },
    });
  },

  /**
   * Incrementa el conteo de tokens utilizados tras una llamada exitosa
   */
  incrementUsage: async (id: string, tokens: number) => {
    return prisma.aiConfiguration.update({
      where: { id },
      data: {
        tokenUsage: { increment: Math.max(1, tokens) },
        lastChecked: new Date(),
      },
    });
  },

  /**
   * Reinicia el consumo de tokens a 0
   */
  resetUsage: async (id: string) => {
    return prisma.aiConfiguration.update({
      where: { id },
      data: {
        tokenUsage: 0,
        lastChecked: new Date(),
      },
    });
  },
};

import axios from 'axios';
import { prisma } from '../prisma/client.js';

const AI_URL = process.env.AI_SERVICES_URL || 'http://localhost:8000/api/v1';

export const lsmService = {
  predictSign: async (imageBase64: string, mode: string = 'fluent', resetCalibration: boolean = false, targetSign?: string) => {
    const aiResponse = await axios.post(`${AI_URL}/lsm/predict`, {
      image_base64: imageBase64,
      mode,
      reset_calibration: resetCalibration,
      target_sign: targetSign,
    });
    return aiResponse.data;
  },

  getGlossary: async () => {
    try {
      const aiResponse = await axios.get(`${AI_URL}/lsm/glossary`, { timeout: 10000 });
      return aiResponse.data;
    } catch {
      return [];
    }
  },

  logSession: async (userId: string, totalSigns: number, accuracy: number, logs: unknown) => {
    return prisma.lsmSession.create({
      data: {
        userId,
        totalSigns,
        accuracy,
        logsData: logs as object,
      },
    });
  },

  getSessions: async (userId: string) => {
    return prisma.lsmSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
  },

  collectSample: async (letter: string, samples?: number[][], images?: string[]) => {
    const aiResponse = await axios.post(`${AI_URL}/lsm/collect-sample`, {
      letter,
      samples,
      images,
    });
    return aiResponse.data;
  },

  retrainModel: async (letter?: string, samples?: number[][], numEpochs: number = 15) => {
    const aiResponse = await axios.post(`${AI_URL}/lsm/retrain`, {
      letter,
      samples,
      num_epochs: numEpochs,
    });
    return aiResponse.data;
  },

  getPostureConfig: async (letter: string, userRole?: string) => {
    const aiResponse = await axios.get(`${AI_URL}/lsm/posture-config/${letter}`, {
      headers: {
        'x-user-role': userRole || '',
      },
    });
    return aiResponse.data;
  },

  savePostureConfig: async (config: any, userRole?: string, userEmail?: string) => {
    const aiResponse = await axios.post(`${AI_URL}/lsm/posture-config`, config, {
      headers: {
        'x-user-role': userRole || '',
        'x-user-email': userEmail || '',
      },
    });
    return aiResponse.data;
  },

  getRefinementStatus: async () => {
    try {
      const aiResponse = await axios.get(`${AI_URL}/lsm/refinement-status`, { timeout: 10000 });
      return aiResponse.data;
    } catch {
      return { success: true, refined_letters: [], manual_postures: {}, total_samples_by_letter: {} };
    }
  },
};

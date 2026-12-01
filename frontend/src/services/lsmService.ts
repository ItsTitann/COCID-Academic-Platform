import { apiClient } from './api/apiClient';
import type { ApiResponse } from '../types/api.types';
import type { 
  LsmGesturePrediction, 
  LsmGlossaryItem, 
  LsmSessionRecord, 
  LsmReadingMode,
  LsmManualPostureConfig,
  LsmRefinementStatus
} from '../types/lsm.types';

export const lsmService = {
  predictFrame: async (
    imageBase64: string,
    mode: LsmReadingMode = 'fluent',
    resetCalibration: boolean = false,
    targetSign?: string
  ): Promise<LsmGesturePrediction> => {
    const res = await apiClient.post<unknown, ApiResponse<LsmGesturePrediction>>('/lsm/predict', {
      image: imageBase64,
      mode,
      reset_calibration: resetCalibration,
      target_sign: targetSign,
    });
    return res.data;
  },

  getGlossary: async (): Promise<LsmGlossaryItem[]> => {
    const res = await apiClient.get<unknown, ApiResponse<LsmGlossaryItem[]>>('/lsm/glossary');
    return res.data;
  },

  saveSession: async (totalSigns: number, accuracy: number, logs: any): Promise<LsmSessionRecord> => {
    const res = await apiClient.post<unknown, ApiResponse<LsmSessionRecord>>('/lsm/sessions', {
      totalSigns,
      accuracy,
      logs,
    });
    return res.data;
  },

  getSessions: async (): Promise<LsmSessionRecord[]> => {
    const res = await apiClient.get<unknown, ApiResponse<LsmSessionRecord[]>>('/lsm/sessions');
    return res.data;
  },

  collectSample: async (letter: string, samples?: number[][], images?: string[]): Promise<any> => {
    const res = await apiClient.post<unknown, ApiResponse<any>>('/lsm/collect-sample', {
      letter,
      samples,
      images,
    });
    return res.data;
  },

  retrainModel: async (letter: string, samples: number[][], numEpochs: number = 15): Promise<any> => {
    const res = await apiClient.post<unknown, ApiResponse<any>>('/lsm/retrain', {
      letter,
      samples,
      num_epochs: numEpochs,
    });
    return res.data;
  },

  getPostureConfig: async (letter: string): Promise<{ success: boolean; config: LsmManualPostureConfig; landmarks?: any[]; is_custom?: boolean }> => {
    const res = await apiClient.get<unknown, ApiResponse<{ success: boolean; config: LsmManualPostureConfig; landmarks?: any[]; is_custom?: boolean }>>(`/lsm/posture-config/${letter}`);
    return res.data;
  },

  savePostureConfig: async (config: LsmManualPostureConfig): Promise<{ success: boolean; message: string; config: LsmManualPostureConfig; landmarks?: any[] }> => {
    const res = await apiClient.post<unknown, ApiResponse<{ success: boolean; message: string; config: LsmManualPostureConfig; landmarks?: any[] }>>('/lsm/posture-config', config);
    return res.data;
  },

  getRefinementStatus: async (): Promise<LsmRefinementStatus> => {
    const res = await apiClient.get<unknown, ApiResponse<LsmRefinementStatus>>('/lsm/refinement-status');
    return res.data;
  },
};

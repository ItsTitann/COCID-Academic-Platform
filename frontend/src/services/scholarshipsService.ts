import { apiClient } from './api/apiClient';
import type { ApiResponse } from '../types/api.types';
import type { ScholarshipOpportunity } from '../types/scholarships.types';

export const scholarshipsService = {
  // BUG-01: Uso de GET sin body acorde al endpoint backend /api/scholarships/recommend
  getRecommendations: async (): Promise<ScholarshipOpportunity[]> => {
    const res = await apiClient.get<unknown, ApiResponse<ScholarshipOpportunity[]>>('/scholarships/recommend');
    return res.data;
  },

  getAllOpportunities: async (): Promise<ScholarshipOpportunity[]> => {
    const res = await apiClient.get<unknown, ApiResponse<ScholarshipOpportunity[]>>('/scholarships');
    return res.data;
  },
};

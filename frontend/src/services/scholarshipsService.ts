import { apiClient } from './api/apiClient';
import type { ApiResponse } from '../types/api.types';
import type {
  CatalogResponsePayload,
  RecommendationResultPayload,
  ScholarshipCreateInput,
  ScholarshipMatchRequest,
  ScholarshipOpportunity,
  StudentProfilePrefill,
} from '../types/scholarships.types';

export const scholarshipsService = {
  getProfilePrefill: async (): Promise<StudentProfilePrefill | null> => {
    try {
      const res = await apiClient.get<unknown, ApiResponse<StudentProfilePrefill | null>>('/scholarships/profile');
      return res.data;
    } catch {
      return null;
    }
  },

  getRecommendations: async (payload: ScholarshipMatchRequest): Promise<RecommendationResultPayload> => {
    const res = await apiClient.post<unknown, ApiResponse<RecommendationResultPayload>>(
      '/scholarships/recommend',
      payload
    );
    return res.data;
  },

  getAllOpportunities: async (includeExpired: boolean = false): Promise<CatalogResponsePayload> => {
    const res = await apiClient.get<unknown, ApiResponse<CatalogResponsePayload>>('/scholarships', {
      params: { includeExpired: includeExpired ? 'true' : 'false' },
    });
    return res.data;
  },

  createOpportunity: async (payload: ScholarshipCreateInput): Promise<ScholarshipOpportunity> => {
    const res = await apiClient.post<unknown, ApiResponse<ScholarshipOpportunity>>('/scholarships', payload);
    return res.data;
  },

  updateOpportunity: async (
    id: string,
    payload: Partial<ScholarshipCreateInput>
  ): Promise<ScholarshipOpportunity> => {
    const res = await apiClient.put<unknown, ApiResponse<ScholarshipOpportunity>>(
      `/scholarships/${encodeURIComponent(id)}`,
      payload
    );
    return res.data;
  },

  deleteOpportunity: async (id: string): Promise<{ success: boolean; deleted_id: string }> => {
    const res = await apiClient.delete<unknown, ApiResponse<{ success: boolean; deleted_id: string }>>(
      `/scholarships/${encodeURIComponent(id)}`
    );
    return res.data;
  },
};

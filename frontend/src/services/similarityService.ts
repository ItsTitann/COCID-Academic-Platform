import { apiClient } from './api/apiClient';
import type { ApiResponse } from '../types/api.types';
import type { 
  SimilarityReport, 
  InstitutionalDocument, 
  ApproveInstitutionalResponse,
  DeleteInstitutionalResponse,
  DailyQuotaInfo
} from '../types/similarity.types';

export const similarityService = {
  /**
   * Consulta la cuota diaria de análisis del usuario (máx. 10 escaneos por día)
   * GET /api/similarity/quota
   */
  getDailyQuota: async (): Promise<ApiResponse<DailyQuotaInfo>> => {
    return apiClient.get('/similarity/quota');
  },

  /**
   * Carga un archivo de manuscrito (PDF, DOCX, TXT)
   * POST /api/similarity/upload
   */
  uploadDocument: async (file: File): Promise<ApiResponse<SimilarityReport>> => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.post('/similarity/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  /**
   * Inicia el análisis NLP del documento
   * POST /api/similarity/analyze/:id
   */
  analyzeDocument: async (reportId: string): Promise<ApiResponse<SimilarityReport>> => {
    return apiClient.post(`/similarity/analyze/${reportId}`);
  },

  /**
   * Obtiene los resultados de un análisis específico
   * GET /api/similarity/result/:id
   */
  getReportResult: async (reportId: string): Promise<ApiResponse<SimilarityReport>> => {
    return apiClient.get(`/similarity/result/${reportId}`);
  },

  /**
   * Obtiene el listado de reportes previos del usuario
   * GET /api/similarity/reports
   */
  getUserReports: async (): Promise<ApiResponse<SimilarityReport[]>> => {
    return apiClient.get('/similarity/reports');
  },

  /**
   * Elimina un reporte del historial
   * DELETE /api/similarity/reports/:id
   */
  deleteReport: async (reportId: string): Promise<ApiResponse<null>> => {
    return apiClient.delete(`/similarity/reports/${reportId}`);
  },

  /**
   * Obtiene la estructura formateada de exportación oficial del reporte
   * GET /api/similarity/reports/:id/export
   */
  exportReportData: async (reportId: string): Promise<ApiResponse<any>> => {
    return apiClient.get(`/similarity/reports/${reportId}/export`);
  },

  /**
   * Dispara manualmente la verificación de la política de retención TTL 5 días (Solo ADMIN)
   * POST /api/similarity/retention/run
   */
  runRetentionCheck: async (): Promise<ApiResponse<any>> => {
    return apiClient.post('/similarity/retention/run');
  },

  // ==============================================================
  // BASE DE CONOCIMIENTO INSTITUCIONAL (RAG / EMBEDDINGS)
  // ==============================================================

  /**
   * Obtiene la lista de documentos institucionales (opcionalmente filtrados por status)
   * GET /api/similarity/institutional
   */
  getInstitutionalDocuments: async (status?: string): Promise<ApiResponse<InstitutionalDocument[]>> => {
    const params = status ? { status } : undefined;
    return apiClient.get('/similarity/institutional', { params });
  },

  /**
   * Obtiene los documentos pendientes de aprobación (Solo ADMIN)
   * GET /api/similarity/institutional/pending
   */
  getPendingInstitutionalDocuments: async (): Promise<ApiResponse<InstitutionalDocument[]>> => {
    return apiClient.get('/similarity/institutional/pending');
  },

  /**
   * Obtiene un documento institucional específico por su ID
   * GET /api/similarity/institutional/:id
   */
  getInstitutionalDocumentById: async (id: string): Promise<ApiResponse<InstitutionalDocument>> => {
    return apiClient.get(`/similarity/institutional/${id}`);
  },

  /**
   * Carga un documento PDF propuesto para la base institucional (máx 10MB)
   * POST /api/similarity/institutional
   */
  uploadInstitutionalDocument: async (file: File, title: string): Promise<ApiResponse<InstitutionalDocument>> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    return apiClient.post('/similarity/institutional', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  /**
   * Aprueba un documento institucional y dispara su vectorización en FastAPI (Solo ADMIN)
   * PUT /api/similarity/institutional/:id/approve
   */
  approveInstitutionalDocument: async (id: string): Promise<ApiResponse<ApproveInstitutionalResponse>> => {
    return apiClient.put(`/similarity/institutional/${id}/approve`);
  },

  /**
   * Rechaza un documento institucional propuesto (Solo ADMIN)
   * PUT /api/similarity/institutional/:id/reject
   */
  rejectInstitutionalDocument: async (id: string, reason?: string): Promise<ApiResponse<InstitutionalDocument>> => {
    return apiClient.put(`/similarity/institutional/${id}/reject`, { reason });
  },

  /**
   * Elimina un documento institucional y purga sus fragmentos del acervo (Solo ADMIN)
   * DELETE /api/similarity/institutional/:id
   */
  deleteInstitutionalDocument: async (id: string): Promise<ApiResponse<DeleteInstitutionalResponse>> => {
    return apiClient.delete(`/similarity/institutional/${id}`);
  },
};

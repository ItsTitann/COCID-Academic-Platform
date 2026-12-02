import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { scholarshipService, type ScholarshipPayload } from '../services/scholarshipService.js';

export const scholarshipController = {
  getProfile: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id || '';
      const profile = await scholarshipService.getProfilePrefill(userId);
      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  },

  getRecommendations: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id || '';
      const body = req.method === 'POST' ? req.body : req.query;
      const includeExpired = req.user?.rol === 'ADMIN' && Boolean(body?.includeExpired);

      const recommendations = await scholarshipService.getRecommendations(userId, {
        gpa: body?.gpa !== undefined ? Number(body.gpa) : undefined,
        academicLevel: body?.academicLevel,
        studyField: body?.studyField,
        interests: Array.isArray(body?.interests) ? body.interests : undefined,
        targetRegion: body?.targetRegion,
        modality: body?.modality,
        languages: Array.isArray(body?.languages) ? body.languages : undefined,
        opportunityType: body?.opportunityType,
        includeExpired,
      });

      res.json({ success: true, data: recommendations });
    } catch (error) {
      next(error);
    }
  },

  getAll: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const includeExpired = req.user?.rol === 'ADMIN' && req.query.includeExpired === 'true';
      const catalog = await scholarshipService.getAll(includeExpired);
      res.json({ success: true, data: catalog });
    } catch (error) {
      next(error);
    }
  },

  create: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const payload = req.body as ScholarshipPayload;
      const userRole = req.user?.rol || '';
      const created = await scholarshipService.createOpportunity(payload, userRole);
      res.status(201).json({ success: true, data: created });
    } catch (error) {
      next(error);
    }
  },

  update: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = req.params.id;
      const id = typeof rawId === 'string' ? rawId : rawId?.[0] || '';
      const payload = req.body as Partial<ScholarshipPayload>;
      const userRole = req.user?.rol || '';
      const updated = await scholarshipService.updateOpportunity(id, payload, userRole);
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  },

  remove: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawId = req.params.id;
      const id = typeof rawId === 'string' ? rawId : rawId?.[0] || '';
      const userRole = req.user?.rol || '';
      const result = await scholarshipService.deleteOpportunity(id, userRole);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
};

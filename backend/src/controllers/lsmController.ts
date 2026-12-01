import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/authMiddleware.js';
import { lsmService } from '../services/lsmService.js';

export const lsmController = {
  predict: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { image, mode, reset_calibration, target_sign } = req.body;
      const prediction = await lsmService.predictSign(image, mode, reset_calibration, target_sign);
      res.json({ success: true, data: prediction });
    } catch (error) {
      next(error);
    }
  },

  saveSession: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id || '';
      const { totalSigns, accuracy, logs } = req.body;
      const session = await lsmService.logSession(userId, totalSigns, accuracy, logs);
      res.status(201).json({ success: true, data: session });
    } catch (error) {
      next(error);
    }
  },

  getSessions: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const userId = req.user?.id || '';
      const sessions = await lsmService.getSessions(userId);
      res.json({ success: true, data: sessions });
    } catch (error) {
      next(error);
    }
  },

  getGlossary: async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const glossary = await lsmService.getGlossary();
      res.json({ success: true, data: glossary });
    } catch (error) {
      next(error);
    }
  },

  collectSample: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { letter, samples, images } = req.body;
      const result = await lsmService.collectSample(letter, samples, images);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  retrain: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { letter, samples, num_epochs } = req.body;
      const result = await lsmService.retrainModel(letter, samples, num_epochs);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  getPostureConfig: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const rawLetter = req.params.letter;
      const letter = (typeof rawLetter === 'string' ? rawLetter : rawLetter?.[0] || 'A').toUpperCase();
      const userRole = req.user?.rol;
      const result = await lsmService.getPostureConfig(letter, userRole);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  savePostureConfig: async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const config = req.body;
      const userRole = req.user?.rol;
      const userEmail = req.user?.email;
      const result = await lsmService.savePostureConfig(config, userRole, userEmail);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  getRefinementStatus: async (_req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await lsmService.getRefinementStatus();
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },
};

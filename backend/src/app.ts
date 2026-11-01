import express, { Express } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import routes from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

export const createApp = (): Express => {
  const app = express();

  // Middleware
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  }));
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Exposición estática de /uploads para servir documentos multimedia y PDFs institucionales
  const uploadsPath = fs.existsSync(path.join(process.cwd(), 'uploads'))
    ? path.join(process.cwd(), 'uploads')
    : path.join(process.cwd(), 'backend', 'uploads');
  app.use('/uploads', express.static(uploadsPath));

  // Routes
  app.use('/api', routes);

  // Global Error Handler
  app.use(errorHandler);

  return app;
};

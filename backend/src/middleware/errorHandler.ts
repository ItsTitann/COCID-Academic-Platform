import { Request, Response, NextFunction } from 'express';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[Error Middleware]:', err);

  if ((err as any).code === 'LIMIT_FILE_SIZE') {
    res.status(400).json({
      success: false,
      code: 'FILE_TOO_LARGE',
      message: 'El archivo excede el tamaño máximo permitido de 2 MB (máx. ~5,000 palabras / 15 páginas).',
    });
    return;
  }

  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Error interno del servidor en COCID',
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

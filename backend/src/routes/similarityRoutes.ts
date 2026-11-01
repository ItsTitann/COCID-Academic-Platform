import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { similarityController } from '../controllers/similarityController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

// Asegurar directorio de almacenamiento para documentos
const uploadDir = path.join(process.cwd(), 'uploads', 'documents');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Asegurar directorio de almacenamiento para documentos institucionales (Base de Conocimiento)
const institutionalUploadDir = path.join(process.cwd(), 'uploads', 'institutional');
if (!fs.existsSync(institutionalUploadDir)) {
  fs.mkdirSync(institutionalUploadDir, { recursive: true });
}

// Configuración de almacenamiento Multer para documentos de alumnos/docentes
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname);
    cb(null, `doc-${uniqueSuffix}${ext}`);
  },
});

// Configuración de almacenamiento Multer para documentos institucionales
const institutionalStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, institutionalUploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `inst-${uniqueSuffix}${ext}`);
  },
});

// Validación de formatos institucionales (PDF, DOCX, TXT) y tamaño (máx 50MB) para análisis general
const fileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const allowedExtensions = ['.pdf', '.docx', '.doc', '.txt'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  const allowedMimeTypes = [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain',
    'application/octet-stream', // fallback común de navegadores para docx/txt
  ];

  if (allowedExtensions.includes(ext) || allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Formato no permitido. Solo se admiten archivos PDF, DOCX y TXT.'));
  }
};

// Validación estricta para la base de conocimiento institucional: Única y exclusivamente PDF
const institutionalFileFilter = (
  _req: any,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback
) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  if (ext === '.pdf' && (mime === 'application/pdf' || mime === 'application/x-pdf')) {
    cb(null, true);
  } else {
    cb(new Error('Formato no permitido. La base de conocimiento institucional admite estricta y exclusivamente archivos PDF (.pdf).'));
  }
};

// Límite estricto de 2 MB para análisis de similitud general (máx. ~5,000 palabras / 15 páginas)
const MAX_SIMILARITY_FILE_SIZE = 2 * 1024 * 1024;

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_SIMILARITY_FILE_SIZE,
  },
});

// Middleware para atrapar y formatear limpiamente errores de peso y formato de Multer
const uploadDocumentMiddleware = (req: any, res: any, next: any) => {
  upload.single('file')(req, res, (err: any) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          code: 'FILE_TOO_LARGE',
          message: 'El archivo excede el tamaño máximo permitido de 2 MB (máx. ~5,000 palabras / 15 páginas). Por favor seleccione un archivo más ligero.',
        });
      }
      return res.status(400).json({
        success: false,
        code: 'INVALID_FILE',
        message: err.message || 'Formato de archivo no válido. Solo se admiten archivos PDF, DOCX y TXT.',
      });
    }
    next();
  });
};

// Multer con límite estricto de 10 MB para documentos institucionales
const uploadInstitutional = multer({
  storage: institutionalStorage,
  fileFilter: institutionalFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB límite estricto
  },
});

// Todas las rutas requieren autenticación institucional JWT
router.use(authenticateJwt);

// Endpoints del módulo de similitud académica
router.get('/quota', similarityController.getQuota);
router.post('/upload', uploadDocumentMiddleware, similarityController.upload);
router.post('/analyze/:id', similarityController.analyze);
router.get('/result/:id', similarityController.getResult);
router.get('/reports', similarityController.getReports);
router.get('/reports/:id/export', similarityController.exportReport);
router.get('/reports/:id', similarityController.getResult);
router.delete('/reports/:id', similarityController.deleteReport);

// Ejecución manual de la política de expiración y retención (TTL 5 días) (Solo ADMIN)
router.post('/retention/run', authorizeRoles('ADMIN'), similarityController.runRetentionCheck);

// ==============================================================
// BASE DE CONOCIMIENTO INSTITUCIONAL (RAG / EMBEDDINGS)
// ==============================================================

/**
 * POST /api/similarity/institutional
 * Sube un documento propuesto para la base de conocimiento (status: PENDING). Límite estricto 10MB, solo PDF.
 */
router.post('/institutional', uploadInstitutional.single('file'), similarityController.uploadInstitutional);

/**
 * GET /api/similarity/institutional/pending
 * Lista los documentos institucionales pendientes de aprobación (Solo ADMIN)
 */
router.get('/institutional/pending', authorizeRoles('ADMIN'), similarityController.getPendingInstitutional);

/**
 * GET /api/similarity/institutional
 * Lista todos los documentos institucionales o filtrados por status (?status=APPROVED)
 */
router.get('/institutional', similarityController.getAllInstitutional);

/**
 * GET /api/similarity/institutional/:id
 * Obtiene el detalle de un documento institucional específico
 */
router.get('/institutional/:id', similarityController.getInstitutionalById);

/**
 * PUT /api/similarity/institutional/:id/approve
 * Aprueba un documento institucional y dispara la vectorización RAG en FastAPI (Solo ADMIN)
 */
router.put('/institutional/:id/approve', authorizeRoles('ADMIN'), similarityController.approveInstitutional);

/**
 * PUT /api/similarity/institutional/:id/reject
 * Rechaza un documento propuesto (Solo ADMIN)
 */
router.put('/institutional/:id/reject', authorizeRoles('ADMIN'), similarityController.rejectInstitutional);

/**
 * DELETE /api/similarity/institutional/:id
 * Elimina / Da de baja un documento institucional y purga sus vectores (Solo ADMIN)
 */
router.delete('/institutional/:id', authorizeRoles('ADMIN'), similarityController.deleteInstitutional);

// SEC-02: Endpoint protegido para descarga segura de manuscritos (reemplaza express.static)
router.get('/documents/:fileName/download', (req, res, next) => {
  try {
    const fileName = path.basename(req.params.fileName); // Sanitización contra Path Traversal
    const filePath = path.join(uploadDir, fileName);

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ success: false, message: 'El documento solicitado no existe o fue eliminado.' });
      return;
    }

    res.download(filePath, fileName);
  } catch (error) {
    next(error);
  }
});

export default router;

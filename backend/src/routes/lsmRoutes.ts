import { Router } from 'express';
import { lsmController } from '../controllers/lsmController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(authenticateJwt);
router.post('/predict', lsmController.predict);
router.post('/sessions', lsmController.saveSession);
router.get('/sessions', lsmController.getSessions);
router.get('/glossary', lsmController.getGlossary);
router.post('/collect-sample', lsmController.collectSample);
router.post('/retrain', lsmController.retrain);

// Endpoints de configuración manual de posturas (Exclusivos para Administrador)
router.get('/posture-config/:letter', authorizeRoles('ADMIN'), lsmController.getPostureConfig);
router.post('/posture-config', authorizeRoles('ADMIN'), lsmController.savePostureConfig);

// Estado de refinamiento persistente (accesible a usuarios autenticados)
router.get('/refinement-status', lsmController.getRefinementStatus);

export default router;

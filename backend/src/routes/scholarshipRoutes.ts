import { Router } from 'express';
import { scholarshipController } from '../controllers/scholarshipController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

router.use(authenticateJwt);

router.get('/', scholarshipController.getAll);
router.get('/profile', scholarshipController.getProfile);
router.get('/recommend', scholarshipController.getRecommendations);
router.post('/recommend', scholarshipController.getRecommendations);

// Administración del catálogo dinámico de becas, cursos y posgrados (Exclusivo ADMIN)
router.post('/', authorizeRoles('ADMIN'), scholarshipController.create);
router.put('/:id', authorizeRoles('ADMIN'), scholarshipController.update);
router.delete('/:id', authorizeRoles('ADMIN'), scholarshipController.remove);

export default router;

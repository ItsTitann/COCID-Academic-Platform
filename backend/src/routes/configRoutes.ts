import { Router } from 'express';
import { configController } from '../controllers/configController.js';
import { authenticateJwt } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = Router();

// CRÍTICO: Todas las rutas de configuración de IA requieren autenticación JWT y rol estricto ADMIN
router.use(authenticateJwt);
router.use(authorizeRoles('ADMIN'));

/**
 * GET /api/config/ai
 * Listar todas las configuraciones y métricas
 */
router.get('/ai', configController.getAll);

/**
 * POST /api/config/ai
 * Agregar una nueva API Key
 */
router.post('/ai', configController.create);

/**
 * PUT /api/config/ai/:id/active
 * Establecer una API Key como activa
 */
router.put('/ai/:id/active', configController.setActive);

/**
 * PUT /api/config/ai/:id
 * Actualizar límites, modelo o clave
 */
router.put('/ai/:id', configController.update);

/**
 * DELETE /api/config/ai/:id
 * Eliminar una configuración
 */
router.delete('/ai/:id', configController.delete);

/**
 * POST /api/config/ai/:id/reset-usage
 * Reiniciar consumo de tokens
 */
router.post('/ai/:id/reset-usage', configController.resetUsage);

/**
 * POST /api/config/ai/test
 * Probar conexión en vivo con cualquier proveedor antes de guardar
 */
router.post('/ai/test', configController.testConnection);

/**
 * POST /api/config/ai/:id/test
 * Probar conexión de una configuración registrada
 */
router.post('/ai/:id/test', configController.testConnection);

export default router;

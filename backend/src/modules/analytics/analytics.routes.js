import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { getWardenAnalytics } from './analytics.controller.js';

const router = Router();

router.use(authenticate);
router.get('/warden', authorizeRoles('ADMIN', 'WARDEN'), getWardenAnalytics);

export default router;

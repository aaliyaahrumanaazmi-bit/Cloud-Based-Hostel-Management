import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { scanQrSchema } from './attendance.validation.js';
import {
  getMyQrPass,
  listAttendanceLogs,
  scanQrGatePass,
} from './attendance.controller.js';

const router = Router();

router.use(authenticate);

router.get('/my-qr', authorizeRoles('STUDENT'), getMyQrPass);
router.post('/scan', authorizeRoles('ADMIN', 'WARDEN'), validate(scanQrSchema), scanQrGatePass);
router.get('/logs', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), listAttendanceLogs);

export default router;

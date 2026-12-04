import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  createMenuSchema,
  feedbackSchema,
  optInSchema,
  wastageSchema,
} from './mess.validation.js';
import {
  listMenus,
  listWastage,
  recordWastage,
  submitFeedback,
  toggleOptIn,
  upsertMenu,
} from './mess.controller.js';

const router = Router();

router.use(authenticate);

router.get('/menu', listMenus);
router.post('/menu', authorizeRoles('ADMIN', 'WARDEN', 'MESS_STAFF'), validate(createMenuSchema), upsertMenu);
router.post('/opt-in', authorizeRoles('STUDENT'), validate(optInSchema), toggleOptIn);
router.post('/feedback', authorizeRoles('STUDENT'), validate(feedbackSchema), submitFeedback);
router.get('/wastage', authorizeRoles('ADMIN', 'WARDEN', 'MESS_STAFF'), listWastage);
router.post('/wastage', authorizeRoles('ADMIN', 'WARDEN', 'MESS_STAFF'), validate(wastageSchema), recordWastage);

export default router;

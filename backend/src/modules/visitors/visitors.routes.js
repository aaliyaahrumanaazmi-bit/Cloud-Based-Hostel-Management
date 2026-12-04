
import { Router } from 'express';

import {
  authenticate,
  authorizeRoles,
} from '../../middleware/auth.js';

import { validate } from '../../middleware/validate.js';

import {
  createVisitorSchema,
  updateVisitorStatusSchema,
} from './visitors.validation.js';

import {
  createVisitor,
  listVisitors,
  updateVisitorStatus,
} from './visitors.controller.js';

const router = Router();

router.use(authenticate);

// Students can create visitor requests
router.post(
  '/',
  authorizeRoles('STUDENT'),
  validate(createVisitorSchema),
  createVisitor
);

// Students see their own requests; Wardens/Admin see all
router.get(
  '/',
  authorizeRoles('STUDENT', 'WARDEN', 'ADMIN'),
  listVisitors
);

// Wardens/Admin can approve, reject and manage visitor entry/exit
router.patch(
  '/:id/status',
  authorizeRoles('WARDEN', 'ADMIN'),
  validate(updateVisitorStatusSchema),
  updateVisitorStatus
);

export default router;


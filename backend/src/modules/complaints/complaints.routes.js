import { Router } from 'express';
import multer from 'multer';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../middleware/errorHandler.js';
import {
  createComplaintSchema,
  updateComplaintStatusSchema,
} from './complaints.validation.js';
import {
  createComplaint,
  listComplaints,
  triggerSlaEscalation,
  updateComplaintStatus,
} from './complaints.controller.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new AppError('Only image attachments are allowed.', 400));
    }
    cb(null, true);
  },
});

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), listComplaints);
router.post(
  '/',
  authorizeRoles('STUDENT'),
  upload.single('photo'),
  validate(createComplaintSchema),
  createComplaint
);
router.patch(
  '/:id/status',
  authorizeRoles('ADMIN', 'WARDEN'),
  validate(updateComplaintStatusSchema),
  updateComplaintStatus
);
router.post(
  '/escalate-sla',
  authorizeRoles('ADMIN', 'WARDEN'),
  triggerSlaEscalation
);

export default router;

import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createFeeSchema, verifyPaymentSchema } from './fees.validation.js';
import {
  createFeeRecord,
  createRazorpayOrder,
  getFeeReceipt,
  listFees,
  sendFeeReminder,
  verifyRazorpayPayment,
} from './fees.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), listFees);
router.post('/', authorizeRoles('ADMIN', 'WARDEN'), validate(createFeeSchema), createFeeRecord);
router.post('/:id/create-order', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), createRazorpayOrder);
router.post(
  '/:id/verify',
  authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'),
  validate(verifyPaymentSchema),
  verifyRazorpayPayment
);
router.get('/:id/receipt', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), getFeeReceipt);
router.post('/:id/remind', authorizeRoles('ADMIN', 'WARDEN'), sendFeeReminder);

export default router;

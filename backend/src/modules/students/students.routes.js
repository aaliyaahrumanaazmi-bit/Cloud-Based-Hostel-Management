import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { createStudentSchema, updateStudentSchema } from './students.validation.js';
import {
  createStudent,
  deactivateStudent,
  getMyDashboardProfile,
  getStudentById,
  listStudents,
  updateStudent,
} from './students.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', authorizeRoles('STUDENT'), getMyDashboardProfile);
router.get('/', authorizeRoles('ADMIN', 'WARDEN'), listStudents);
router.post('/', authorizeRoles('ADMIN', 'WARDEN'), validate(createStudentSchema), createStudent);
router.get('/:id', authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'), getStudentById);
router.patch(
  '/:id',
  authorizeRoles('ADMIN', 'WARDEN', 'STUDENT'),
  validate(updateStudentSchema),
  updateStudent
);
router.delete('/:id', authorizeRoles('ADMIN'), deactivateStudent);

export default router;

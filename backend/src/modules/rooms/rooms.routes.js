import { Router } from 'express';
import { authenticate, authorizeRoles } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  allocateRoomSchema,
  createBlockSchema,
  createRoomSchema,
} from './rooms.validation.js';
import {
  allocateRoom,
  createBlock,
  createRoom,
  getSmartMatchSuggestions,
  listBlocks,
  listRooms,
  smartAllocateRoom,
} from './rooms.controller.js';

const router = Router();

router.use(authenticate);

router.get('/blocks', listBlocks);
router.post('/blocks', authorizeRoles('ADMIN', 'WARDEN'), validate(createBlockSchema), createBlock);

router.get('/', listRooms);
router.post('/', authorizeRoles('ADMIN', 'WARDEN'), validate(createRoomSchema), createRoom);
router.post('/allocate', authorizeRoles('ADMIN', 'WARDEN'), validate(allocateRoomSchema), allocateRoom);

// Member 2: Smart roommate & room allocation endpoints
router.get('/smart-match/:studentId', authorizeRoles('ADMIN', 'WARDEN'), getSmartMatchSuggestions);
router.post('/smart-allocate/:studentId', authorizeRoles('ADMIN', 'WARDEN'), smartAllocateRoom);

export default router;

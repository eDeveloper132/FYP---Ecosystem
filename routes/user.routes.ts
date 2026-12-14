import { Router } from 'express';
import {
  changeUserPassword,
  createUser,
  getAllUsers,
  getUserById,
  updateUserStatus
} from '../controllers/user.controller.js';
import { authenticate, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/', getAllUsers);
router.post('/', createUser);
router.get('/:userId', getUserById);
router.put('/:userId/password', changeUserPassword);
router.put('/:userId/status', updateUserStatus);

export default router;

import { Router } from 'express';
import {
    getPendingUsers,
    getAllUsers,
    getUserById,
    approveUser,
    updateUserRole,
    updateUser,
    terminateUser,
    createUser,
} from '../controllers/userController';
import { authenticate } from '../middlewares/authMiddleware';
import { requireRoles } from '../middlewares/roleGuard';
import { Role } from '../models/User';

const router = Router();

// All routes here require Admin or Informaticien
router.use(authenticate);

router.post('/', requireRoles(Role.ADMIN), createUser);
router.get('/pending', requireRoles(Role.ADMIN), getPendingUsers);
router.get('/', requireRoles(Role.ADMIN, Role.INFORMATICIEN), getAllUsers);
router.get('/:id', requireRoles(Role.ADMIN, Role.INFORMATICIEN), getUserById);
router.put('/:id', requireRoles(Role.ADMIN), updateUser);
router.patch('/:id/approve', requireRoles(Role.ADMIN, Role.INFORMATICIEN), approveUser);
router.patch('/:id/role', requireRoles(Role.ADMIN), updateUserRole);
router.patch('/:id/terminate', requireRoles(Role.ADMIN, Role.INFORMATICIEN), terminateUser);

export default router;

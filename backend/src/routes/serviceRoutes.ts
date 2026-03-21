import { Router } from 'express';
import { getAllServices, getServiceById } from '../controllers/serviceController';
import { authenticate } from '../middlewares/authMiddleware';

const router = Router();

// All service routes are protected
router.use(authenticate);

router.get('/', getAllServices);
router.get('/:id', getServiceById);

export default router;

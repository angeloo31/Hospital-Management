import { Router } from 'express';
import {
  createConsultation,
  getConsultationById,
  getConsultationByRdv,
  getPatientConsultations,
  updateConsultation,
} from '../controllers/consultationController';
import { authenticate } from '../middlewares/authMiddleware';
import { isDoctor, blockSecretaire } from '../middlewares/roleGuard';

const router = Router();

// ALL consultation routes are blocked for SECRETAIRE
router.use(authenticate, blockSecretaire);

router.post('/', isDoctor, createConsultation);
router.get('/rdv/:rdvId', isDoctor, getConsultationByRdv);
router.get('/patient/:patientId', isDoctor, getPatientConsultations);
router.get('/:id', isDoctor, getConsultationById);
router.put('/:id', isDoctor, updateConsultation);

export default router;

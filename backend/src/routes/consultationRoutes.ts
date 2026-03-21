import { Router } from 'express';
import {
  createConsultation,
  getConsultationById,
  getConsultationByRdv,
  getPatientConsultations,
  updateConsultation,
  getAllConsultations,
} from '../controllers/consultationController';
import { authenticate } from '../middlewares/authMiddleware';
import { isDoctor, blockSecretaire, requireRoles } from '../middlewares/roleGuard';
import { Role } from '../models/User';

const router = Router();

// ALL consultation routes are blocked for SECRETAIRE
router.use(authenticate, blockSecretaire);

router.get('/', requireRoles(Role.MEDECIN, Role.ADMIN, Role.INFIRMIER), getAllConsultations);
router.post('/', isDoctor, createConsultation);
router.get('/rdv/:rdvId', isDoctor, getConsultationByRdv);
router.get('/patient/:patientId', isDoctor, getPatientConsultations);
router.get('/:id', isDoctor, getConsultationById);
router.put('/:id', isDoctor, updateConsultation);

export default router;

import { Router } from 'express';
import {
  getByPatient,
  getById,
  createHospitalization,
  updateHospitalization,
  deleteHospitalization,
  addDailyFollowup,
  deleteDailyFollowup,
  uploadImagingFile,
  deleteImagingFile,
  uploadImaging,
} from '../controllers/hospitalizationController';
import { authenticate } from '../middlewares/authMiddleware';
import { isAnyRole } from '../middlewares/roleGuard';

const router = Router();

router.use(authenticate);

// Lister toutes les hospitalisations d'un patient
router.get('/patient/:patientId', isAnyRole, getByPatient);

// Créer une hospitalisation pour un patient
router.post('/patient/:patientId', isAnyRole, createHospitalization);

// CRUD d'une hospitalisation
router.get('/:id', isAnyRole, getById);
router.put('/:id', isAnyRole, updateHospitalization);
router.delete('/:id', isAnyRole, deleteHospitalization);

// Suivi journalier
router.post('/:id/followup', isAnyRole, addDailyFollowup);
router.delete('/:id/followup/:followupId', isAnyRole, deleteDailyFollowup);

// Imagerie médicale
router.post('/:id/imaging', isAnyRole, uploadImaging.single('file'), uploadImagingFile);
router.delete('/:id/imaging/:imagingType/:fileId', isAnyRole, deleteImagingFile);

export default router;

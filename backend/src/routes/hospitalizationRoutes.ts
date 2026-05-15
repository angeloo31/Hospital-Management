import { Router } from 'express';
import {
  getByPatient, getById,
  createHospitalization, updateHospitalization, deleteHospitalization,
  addDailyFollowup, deleteDailyFollowup,
  uploadImagingFile, deleteImagingFile, uploadImaging,
  uploadDicomSeries, deleteDicomSeries, downloadDicomSeries, uploadDicomFolder,
} from '../controllers/hospitalizationController';
import { authenticate } from '../middlewares/authMiddleware';
import { isAnyRole } from '../middlewares/roleGuard';

const router = Router();
router.use(authenticate);

// ── CRUD hospitalisation ──────────────────────────────────────────────────────
router.get('/patient/:patientId',  isAnyRole, getByPatient);
router.post('/patient/:patientId', isAnyRole, createHospitalization);
router.get('/:id',    isAnyRole, getById);
router.put('/:id',    isAnyRole, updateHospitalization);
router.delete('/:id', isAnyRole, deleteHospitalization);

// ── Suivi journalier ──────────────────────────────────────────────────────────
router.post('/:id/followup',               isAnyRole, addDailyFollowup);
router.delete('/:id/followup/:followupId', isAnyRole, deleteDailyFollowup);

// ── Imagerie — fichier unique (rétrocompatibilité) ────────────────────────────
router.post('/:id/imaging',                        isAnyRole, uploadImaging.single('file'), uploadImagingFile);
router.delete('/:id/imaging/:imagingType/:fileId', isAnyRole, deleteImagingFile);

// ── Imagerie — série DICOM complète (dossier de N fichiers) ──────────────────
// POST  : upload d'une série (FormData, files[])
// GET   : télécharger la série sous forme de zip
// DELETE: supprimer la série et ses fichiers
router.post('/:id/imaging-series',                    isAnyRole, uploadDicomFolder.array('files', 2000), uploadDicomSeries);
router.get('/:id/imaging-series/:seriesId/download',  isAnyRole, downloadDicomSeries);
router.delete('/:id/imaging-series/:seriesId',        isAnyRole, deleteDicomSeries);

export default router;

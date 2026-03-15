import { Response } from 'express';
import { z } from 'zod';
import Consultation from '../models/Consultation';
import RendezVous, { RdvStatus } from '../models/RendezVous';
import { AuthRequest } from '../middlewares/authMiddleware';
import { Role } from '../models/User';
import logger from '../config/logger';

const createConsultationSchema = z.object({
  rendezvous: z.string().min(1, 'Rendez-vous requis'),
  diagnosticPrincipal: z.string().min(3, 'Diagnostic principal requis'),
  examenClinique: z.string().min(3, 'Examen clinique requis'),
  conclusion: z.string().min(3, 'Conclusion requise'),
  traitementPrescrit: z.string().optional(),
  recommendations: z.string().optional(),
  notes: z.string().optional(),
});

export const createConsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = createConsultationSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ message: result.error.errors[0].message, errors: result.error.errors });
      return;
    }

    // Find the RDV
    const rdv = await RendezVous.findById(result.data.rendezvous);
    if (!rdv) {
      res.status(404).json({ message: 'Rendez-vous introuvable' });
      return;
    }

    // JUNIOR can only create consultation for own RDV
    if (req.user?.role === Role.JUNIOR && rdv.medecin.toString() !== req.user._id.toString()) {
      res.status(403).json({ message: 'Vous ne pouvez créer des consultations que pour vos propres patients' });
      return;
    }

    // Check if consultation already exists
    const existing = await Consultation.findOne({ rendezvous: result.data.rendezvous });
    if (existing) {
      res.status(409).json({ message: 'Une consultation existe déjà pour ce rendez-vous' });
      return;
    }

    const consultation = await Consultation.create({
      ...result.data,
      patient: rdv.patient,
      medecin: rdv.medecin,
    });

    // Update RDV status to TERMINE
    rdv.status = RdvStatus.TERMINE;
    await rdv.save();

    const populated = await consultation.populate([
      { path: 'patient', select: 'firstName lastName dossierNumber' },
      { path: 'medecin', select: 'firstName lastName role' },
      { path: 'rendezvous', select: 'dateTime motif' },
    ]);

    res.status(201).json({ consultation: populated, message: 'Consultation créée avec succès' });
  } catch (error) {
    logger.error('Create consultation error:', error);
    res.status(500).json({ message: 'Erreur lors de la création de la consultation' });
  }
};

export const getConsultationById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const consultation = await Consultation.findById(req.params.id)
      .populate('patient', 'firstName lastName dossierNumber birthDate gender phone')
      .populate('medecin', 'firstName lastName role')
      .populate('rendezvous', 'dateTime motif');

    if (!consultation) {
      res.status(404).json({ message: 'Consultation introuvable' });
      return;
    }

    // JUNIOR can only view own consultations
    if (
      req.user?.role === Role.JUNIOR &&
      consultation.medecin.toString() !== req.user._id.toString()
    ) {
      res.status(403).json({ message: 'Accès refusé' });
      return;
    }

    res.json({ consultation });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération de la consultation' });
  }
};

export const getConsultationByRdv = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const consultation = await Consultation.findOne({ rendezvous: req.params.rdvId })
      .populate('patient', 'firstName lastName dossierNumber birthDate gender phone')
      .populate('medecin', 'firstName lastName role')
      .populate('rendezvous', 'dateTime motif');

    if (!consultation) {
      res.status(404).json({ message: 'Aucune consultation pour ce rendez-vous' });
      return;
    }

    res.json({ consultation });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération de la consultation' });
  }
};

export const getPatientConsultations = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const consultations = await Consultation.find({ patient: req.params.patientId })
      .populate('medecin', 'firstName lastName role')
      .populate('rendezvous', 'dateTime motif')
      .sort({ createdAt: -1 });

    res.json({ consultations });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération des consultations' });
  }
};

export const updateConsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updateSchema = createConsultationSchema.omit({ rendezvous: true }).partial();
    const result = updateSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ message: result.error.errors[0].message });
      return;
    }

    const consultation = await Consultation.findById(req.params.id);
    if (!consultation) {
      res.status(404).json({ message: 'Consultation introuvable' });
      return;
    }

    // JUNIOR can only update own consultations
    if (
      req.user?.role === Role.JUNIOR &&
      consultation.medecin.toString() !== req.user._id.toString()
    ) {
      res.status(403).json({ message: 'Vous ne pouvez modifier que vos propres consultations' });
      return;
    }

    const updated = await Consultation.findByIdAndUpdate(
      req.params.id,
      { $set: result.data },
      { new: true, runValidators: true }
    )
      .populate('patient', 'firstName lastName dossierNumber')
      .populate('medecin', 'firstName lastName role')
      .populate('rendezvous', 'dateTime motif');

    res.json({ consultation: updated, message: 'Consultation mise à jour avec succès' });
  } catch (error) {
    logger.error('Update consultation error:', error);
    res.status(500).json({ message: 'Erreur lors de la mise à jour de la consultation' });
  }
};

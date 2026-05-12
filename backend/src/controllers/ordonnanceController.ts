import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import Ordonnance from '../models/Ordonnance';
import Consultation from '../models/Consultation';
import logger from '../config/logger';
import { logAction } from '../services/auditService';
import { AuditAction } from '../models/AuditLog';
import { z } from 'zod';

const DEFAULT_SERVICE_NAME = 'Chirurgie Generale et Cancerogene';

const medicationSchema = z.object({
  name: z.string().min(1, 'Nom du medicament requis'),
  dosage: z.string().min(1, 'Dosage requis'),
  duration: z.string().min(1, 'Duree requise'),
  instructions: z.string().optional(),
});

const createOrdonnanceSchema = z.object({
  consultation: z.string().uuid('ID Consultation invalide'),
  patient: z.string().uuid('ID Patient invalide'),
  serviceName: z.string().optional(),
  pathologie: z.string().optional(),
  isUrgent: z.boolean().optional(),
  reposDays: z.number().int().min(0).optional(),
  nextVisitDate: z.string().optional(),
  medications: z.array(medicationSchema).min(1, 'Au moins un medicament est requis'),
  notes: z.string().optional(),
});

export const createOrdonnance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = createOrdonnanceSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ message: result.error.issues[0].message, errors: result.error.issues });
      return;
    }

    const {
      consultation,
      patient,
      pathologie,
      isUrgent,
      reposDays,
      nextVisitDate,
      medications,
      notes,
    } = result.data;

    const consul = await Consultation.findById(consultation);
    if (!consul) {
      res.status(404).json({ message: 'Consultation introuvable' });
      return;
    }

    const ordonnance = await Ordonnance.create({
      consultation,
      patient,
      medecin: req.user?._id,
      serviceName: DEFAULT_SERVICE_NAME,
      pathologie,
      isUrgent: Boolean(isUrgent),
      reposDays,
      nextVisitDate: nextVisitDate ? new Date(nextVisitDate) : undefined,
      medications,
      notes,
    });

    res.status(201).json({ ordonnance, message: 'Ordonnance creee avec succes' });

    logAction({
      action: AuditAction.CREATE,
      resourceType: 'Ordonnance',
      resourceId: ordonnance._id,
      performedBy: req.user?._id || 'SYSTEM',
      description: `Cree une ordonnance pour le patient ${patient}`,
      newState: ordonnance.toObject(),
    });
  } catch (error) {
    logger.error('Create ordonnance error:', error);
    res.status(500).json({ message: 'Erreur lors de la creation de l\'ordonnance' });
  }
};

export const getOrdonnanceByConsultation = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { consultationId } = req.params;
    const ordonnances = await Ordonnance.find({ consultation: consultationId });
    res.json({ ordonnances });
  } catch (error) {
    logger.error('Get ordonnance error:', error);
    res.status(500).json({ message: 'Erreur lors de la recuperation de l\'ordonnance' });
  }
};

export const getOrdonnanceById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const ordonnance = await Ordonnance.findById(id)
      .populate('patient', 'firstName lastName dossierNumber birthDate gender')
      .populate('medecin', 'firstName lastName specialite numeroOrdre service');

    if (!ordonnance) {
      res.status(404).json({ message: 'Ordonnance introuvable' });
      return;
    }

    res.json({ ordonnance });
  } catch (error) {
    logger.error('Get ordonnance by id error:', error);
    res.status(500).json({ message: 'Erreur lors de la recuperation de l\'ordonnance' });
  }
};

export const updateOrdonnance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const result = createOrdonnanceSchema.partial().safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ message: result.error.issues[0].message, errors: result.error.issues });
      return;
    }

    const payload = {
      ...req.body,
      serviceName: DEFAULT_SERVICE_NAME,
      ...(req.body.nextVisitDate ? { nextVisitDate: new Date(req.body.nextVisitDate) } : {}),
    };

    const ordonnance = await Ordonnance.findByIdAndUpdate(id, payload, { new: true });

    if (!ordonnance) {
      res.status(404).json({ message: 'Ordonnance introuvable' });
      return;
    }

    res.json({ ordonnance, message: 'Ordonnance mise a jour' });

    logAction({
      action: AuditAction.UPDATE,
      resourceType: 'Ordonnance',
      resourceId: id,
      performedBy: req.user?._id || 'SYSTEM',
      description: `Mis a jour l'ordonnance ${id}`,
      newState: ordonnance.toObject(),
    });
  } catch (error) {
    logger.error('Update ordonnance error:', error);
    res.status(500).json({ message: 'Erreur lors de la mise a jour de l\'ordonnance' });
  }
};

export const getAllOrdonnances = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patient, medecin } = req.query;
    const filter: any = {};
    if (patient) filter.patient = patient;
    if (medecin) filter.medecin = medecin;

    const ordonnances = await Ordonnance.find(filter)
      .populate('patient', 'firstName lastName dossierNumber')
      .populate('medecin', 'firstName lastName specialite')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ ordonnances });
  } catch (error) {
    logger.error('Get all ordonnances error:', error);
    res.status(500).json({ message: 'Erreur lors de la recuperation des ordonnances' });
  }
};

export const deleteOrdonnance = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const ordonnance = await Ordonnance.findByIdAndDelete(id);

    if (!ordonnance) {
      res.status(404).json({ message: 'Ordonnance introuvable' });
      return;
    }

    res.json({ message: 'Ordonnance supprimee' });

    logAction({
      action: AuditAction.DELETE,
      resourceType: 'Ordonnance',
      resourceId: id,
      performedBy: req.user?._id || 'SYSTEM',
      description: `Supprime l'ordonnance ${id}`,
      previousState: ordonnance.toObject()
    });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression de l\'ordonnance' });
  }
};

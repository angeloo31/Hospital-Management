import { Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import Hospitalization from '../models/Hospitalization';
import { AuthRequest } from '../middlewares/authMiddleware';
import logger from '../config/logger';

// ── Multer pour les images médicales ─────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = 'uploads/hospitalization/';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  },
});

export const uploadImaging = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB pour DICOM / images hautes résolution
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|pdf|dcm|dicom/i;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    if (ext) return cb(null, true);
    cb(new Error('Format non supporté. Utilisez JPG, PNG, PDF ou DICOM.'));
  },
});

// ── Validation Zod partielle ──────────────────────────────────────────────────
const fnsSchema = z.object({
  gb: z.number().optional(),
  gr: z.number().optional(),
  hb: z.number().optional(),
  ht: z.number().optional(),
  vgm: z.number().optional(),
  tcmh: z.number().optional(),
  ccmh: z.number().optional(),
  plq: z.number().optional(),
}).optional();

const formuleLeucoSchema = z.object({
  neutrophiles: z.number().optional(),
  lymphocytes: z.number().optional(),
  monocytes: z.number().optional(),
  eosinophiles: z.number().optional(),
  basophiles: z.number().optional(),
}).optional();

const hospitalizationSchema = z.object({
  annee: z.string().optional(),
  dossierN: z.string().optional(),
  noBilletSalle: z.string().optional(),
  noLit: z.string().optional(),
  groupage: z.string().optional(),
  rh: z.string().optional(),
  profession: z.string().optional(),
  dateEntree: z.string().optional(),
  dateSortie: z.string().optional(),
  transfert: z.string().optional(),
  deces: z.string().optional(),
  motifAdmission: z.string().optional(),
  diagnostic: z.string().optional(),
  chirurgienTraitantId: z.string().optional(),
  chirurgienTraitantNom: z.string().optional(),

  examenClinique: z.object({
    etatGeneral: z.string().optional(),
    appareilCardioRespiratoire: z.string().optional(),
    histoireMaladie: z.string().optional(),
    appareilGenitoUrinaire: z.string().optional(),
    systemeNerveux: z.string().optional(),
    appareilDigestif: z.string().optional(),
    autresSystemes: z.string().optional(),
  }).optional(),

  motifHospitalisation: z.string().optional(),
  histoireMaladie: z.string().optional(),
  antecedentsMedicaux: z.string().optional(),
  antecedentsChirurgicaux: z.string().optional(),
  allergies: z.string().optional(),

  bilanBiologique: z.object({
    uree: z.number().optional(),
    creatinine: z.number().optional(),
    positif: z.string().optional(),
    negatif: z.string().optional(),
    fns: fnsSchema,
    formuleLeuco: formuleLeucoSchema,
    autresExamens: z.string().optional(),
  }).optional(),
});

// ── GET all hospitalizations for a patient ───────────────────────────────────
export const getByPatient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId } = req.params;
    const hospitalizations = await Hospitalization.find({ patientId })
      .populate('chirurgienTraitantId', 'firstName lastName role')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json({ hospitalizations });
  } catch (error) {
    logger.error('Get hospitalizations error:', error);
    res.status(500).json({ message: 'Erreur lors de la récupération des hospitalisations' });
  }
};

// ── GET single hospitalization ────────────────────────────────────────────────
export const getById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hosp = await Hospitalization.findById(req.params.id)
      .populate('chirurgienTraitantId', 'firstName lastName role specialite')
      .populate('createdBy', 'firstName lastName');

    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    res.json({ hospitalization: hosp });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la récupération' });
  }
};

// ── CREATE hospitalization ────────────────────────────────────────────────────
export const createHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId } = req.params;
    const result = hospitalizationSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({ message: result.error.errors[0].message });
      return;
    }

    const data: any = { ...result.data, patientId, createdBy: req.user!._id };

    if (data.dateEntree) data.dateEntree = new Date(data.dateEntree);
    if (data.dateSortie) data.dateSortie = new Date(data.dateSortie);

    const hosp = await Hospitalization.create(data);

    res.status(201).json({ hospitalization: hosp, message: 'Hospitalisation créée avec succès' });
  } catch (error) {
    logger.error('Create hospitalization error:', error);
    res.status(500).json({ message: 'Erreur lors de la création de l\'hospitalisation' });
  }
};

// ── UPDATE hospitalization (any section) ─────────────────────────────────────
export const updateHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const partialSchema = hospitalizationSchema.partial();
    const result = partialSchema.safeParse(req.body);

    if (!result.success) {
      res.status(400).json({ message: result.error.errors[0].message });
      return;
    }

    const data: any = { ...result.data };
    if (data.dateEntree) data.dateEntree = new Date(data.dateEntree);
    if (data.dateSortie) data.dateSortie = new Date(data.dateSortie);

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $set: data },
      { new: true, runValidators: true }
    )
      .populate('chirurgienTraitantId', 'firstName lastName')
      .populate('createdBy', 'firstName lastName');

    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    res.json({ hospitalization: hosp, message: 'Hospitalisation mise à jour' });
  } catch (error) {
    logger.error('Update hospitalization error:', error);
    res.status(500).json({ message: 'Erreur lors de la mise à jour' });
  }
};

// ── DELETE hospitalization ────────────────────────────────────────────────────
export const deleteHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hosp = await Hospitalization.findByIdAndDelete(req.params.id);
    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    // Supprimer les fichiers d'imagerie associés
    const tryDeleteFiles = (files?: Array<{ filePath: string }>) => {
      (files || []).forEach(f => {
        if (f.filePath && fs.existsSync(f.filePath)) {
          try { fs.unlinkSync(f.filePath); } catch (_) { /* ignore */ }
        }
      });
    };

    if (hosp.bilanMorphologique) {
      const bm = hosp.bilanMorphologique;
      tryDeleteFiles(bm.radiographie);
      tryDeleteFiles(bm.echographie);
      tryDeleteFiles(bm.scanner);
      tryDeleteFiles(bm.irm);
    }

    res.json({ message: 'Hospitalisation supprimée' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression' });
  }
};

// ── ADD daily followup ────────────────────────────────────────────────────────
export const addDailyFollowup = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date, notes, evolution } = req.body;
    if (!date || !notes) {
      res.status(400).json({ message: 'Date et notes sont requis' });
      return;
    }

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          dailyFollowups: {
            date: new Date(date),
            notes,
            evolution,
            createdBy: req.user!._id,
          },
        },
      },
      { new: true }
    );

    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    res.json({ hospitalization: hosp, message: 'Suivi ajouté' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de l\'ajout du suivi' });
  }
};

// ── DELETE daily followup ─────────────────────────────────────────────────────
export const deleteDailyFollowup = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { followupId } = req.params;

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $pull: { dailyFollowups: { _id: followupId } } },
      { new: true }
    );

    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    res.json({ message: 'Suivi supprimé' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression du suivi' });
  }
};

// ── UPLOAD imaging file ───────────────────────────────────────────────────────
export const uploadImagingFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ message: 'Aucun fichier reçu' });
      return;
    }

    const { imagingType, notes } = req.body;
    const validTypes = ['radiographie', 'echographie', 'scanner', 'irm'];

    if (!validTypes.includes(imagingType)) {
      fs.unlinkSync(req.file.path);
      res.status(400).json({ message: 'Type d\'imagerie invalide' });
      return;
    }

    const fileEntry = {
      fileId: uuidv4(),
      filePath: req.file.path,
      originalName: req.file.originalname,
      fileType: req.file.mimetype,
      uploadedAt: new Date(),
      notes: notes || '',
    };

    const updatePath = `bilanMorphologique.${imagingType}`;

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $push: { [updatePath]: fileEntry } },
      { new: true }
    );

    if (!hosp) {
      fs.unlinkSync(req.file.path);
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    res.json({ message: 'Image uploadée avec succès', file: fileEntry, hospitalization: hosp });
  } catch (error) {
    logger.error('Upload imaging error:', error);
    res.status(500).json({ message: 'Erreur lors de l\'upload de l\'image' });
  }
};

// ── DELETE imaging file ───────────────────────────────────────────────────────
export const deleteImagingFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, imagingType, fileId } = req.params;
    const validTypes = ['radiographie', 'echographie', 'scanner', 'irm'];

    if (!validTypes.includes(imagingType)) {
      res.status(400).json({ message: 'Type d\'imagerie invalide' });
      return;
    }

    const hosp = await Hospitalization.findById(id);
    if (!hosp) {
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    const bm = hosp.bilanMorphologique as any;
    const files: Array<{ fileId: string; filePath: string }> = bm?.[imagingType] || [];
    const fileToDelete = files.find(f => f.fileId === fileId);

    if (fileToDelete?.filePath && fs.existsSync(fileToDelete.filePath)) {
      fs.unlinkSync(fileToDelete.filePath);
    }

    const updatePath = `bilanMorphologique.${imagingType}`;
    await Hospitalization.findByIdAndUpdate(
      id,
      { $pull: { [updatePath]: { fileId } } },
      { new: true }
    );

    res.json({ message: 'Image supprimée' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur lors de la suppression de l\'image' });
  }
};

import { Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import Hospitalization from '../models/Hospitalization';
import { AuthRequest } from '../middlewares/authMiddleware';
import logger from '../config/logger';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTES
// ─────────────────────────────────────────────────────────────────────────────
const UPLOAD_ROOT = 'uploads/hospitalization';
const VALID_IMAGING_TYPES = ['radiographie', 'echographie', 'scanner', 'irm'] as const;
type ImagingType = typeof VALID_IMAGING_TYPES[number];

const MODALITY_MAP: Record<ImagingType, string> = {
  radiographie: 'RX',
  echographie:  'US',
  scanner:      'CT',
  irm:          'MR',
};

// ─────────────────────────────────────────────────────────────────────────────
// MULTER — fichier unique (rétrocompatibilité)
// ─────────────────────────────────────────────────────────────────────────────
const singleStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = `${UPLOAD_ROOT}/`;
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`);
  },
});

export const uploadImaging = multer({
  storage: singleStorage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (/\.(jpe?g|png|pdf|dcm|dicom)$/i.test(file.originalname)) return cb(null, true);
    cb(new Error('Format non supporte. Utilisez JPG, PNG, PDF ou DICOM.'));
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// MULTER — upload dossier DICOM entier (multer.array, N fichiers)
// Chaque fichier est stocké dans :
//   uploads/hospitalization/{hospId}/{imagingType}/{seriesId}/{originalname}
// ─────────────────────────────────────────────────────────────────────────────

/**
 * stockage temporaire  — on va déplacer les fichiers après coup
 * parce qu'on a besoin du body (hospId, imagingType) pour construire le chemin.
 */
const tmpStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const tmp = `${UPLOAD_ROOT}/_tmp/`;
    fs.mkdirSync(tmp, { recursive: true });
    cb(null, tmp);
  },
  filename: (_req, file, cb) => {
    // On garde le nom original pour le tri (1-001.dcm, 1-002.dcm …)
    cb(null, file.originalname);
  },
});

export const uploadDicomFolder = multer({
  storage: tmpStorage,
  limits: {
    fileSize: 200 * 1024 * 1024,   // 200 MB par fichier
    files: 2000,                    // max 2000 fichiers par série
  },
  fileFilter: (_req, file, cb) => {
    // Accepte DICOM, JPEG, PNG, PDF
    if (/\.(dcm|dicom|jpe?g|png|pdf)$/i.test(file.originalname) || file.mimetype === 'application/dicom') {
      return cb(null, true);
    }
    // Fichiers sans extension (certains DICOM n'ont pas d'extension)
    if (!path.extname(file.originalname)) return cb(null, true);
    cb(new Error(`Fichier non accepte: ${file.originalname}`));
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATION ZOD
// ─────────────────────────────────────────────────────────────────────────────
const fnsSchema = z.object({
  gb: z.number().optional(), gr: z.number().optional(), hb: z.number().optional(),
  ht: z.number().optional(), vgm: z.number().optional(), tcmh: z.number().optional(),
  ccmh: z.number().optional(), plq: z.number().optional(),
}).optional();

const formuleLeucoSchema = z.object({
  neutrophiles: z.number().optional(), lymphocytes: z.number().optional(),
  monocytes: z.number().optional(), eosinophiles: z.number().optional(), basophiles: z.number().optional(),
}).optional();

const hospitalizationSchema = z.object({
  annee: z.string().optional(), dossierN: z.string().optional(),
  noBilletSalle: z.string().optional(), noLit: z.string().optional(),
  groupage: z.string().optional(), rh: z.string().optional(),
  profession: z.string().optional(), dateEntree: z.string().optional(),
  dateSortie: z.string().optional(), transfert: z.string().optional(),
  deces: z.string().optional(), motifAdmission: z.string().optional(),
  diagnostic: z.string().optional(), chirurgienTraitantId: z.string().optional(),
  chirurgienTraitantNom: z.string().optional(),
  examenClinique: z.object({
    etatGeneral: z.string().optional(), appareilCardioRespiratoire: z.string().optional(),
    histoireMaladie: z.string().optional(), appareilGenitoUrinaire: z.string().optional(),
    systemeNerveux: z.string().optional(), appareilDigestif: z.string().optional(),
    autresSystemes: z.string().optional(),
  }).optional(),
  motifHospitalisation: z.string().optional(), histoireMaladie: z.string().optional(),
  antecedentsMedicaux: z.string().optional(), antecedentsChirurgicaux: z.string().optional(),
  allergies: z.string().optional(),
  bilanBiologique: z.object({
    uree: z.number().optional(), creatinine: z.number().optional(),
    positif: z.string().optional(), negatif: z.string().optional(),
    fns: fnsSchema, formuleLeuco: formuleLeucoSchema, autresExamens: z.string().optional(),
  }).optional(),
  protocoleOperatoire: z.object({
    nomOperateur: z.string().optional(), aide: z.string().optional(),
    anesthesistes: z.string().optional(), diagnosticOperatoire: z.string().optional(),
    contenuProtocole: z.string().optional(),
  }).optional(),
});

// ─────────────────────────────────────────────────────────────────────────────
// CRUD DE BASE
// ─────────────────────────────────────────────────────────────────────────────
export const getByPatient = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hospitalizations = await Hospitalization.find({ patientId: req.params.patientId })
      .populate('chirurgienTraitantId', 'firstName lastName role')
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });
    res.json({ hospitalizations });
  } catch (error) {
    logger.error('getByPatient error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const getById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hosp = await Hospitalization.findById(req.params.id)
      .populate('chirurgienTraitantId', 'firstName lastName role specialite')
      .populate('createdBy', 'firstName lastName');
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }
    res.json({ hospitalization: hosp });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const createHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = hospitalizationSchema.safeParse(req.body);
    if (!result.success) { res.status(400).json({ message: result.error.errors[0].message }); return; }

    const data: any = { ...result.data, patientId: req.params.patientId, createdBy: req.user!._id };
    if (data.dateEntree) data.dateEntree = new Date(data.dateEntree);
    if (data.dateSortie) data.dateSortie = new Date(data.dateSortie);

    const hosp = await Hospitalization.create(data);
    res.status(201).json({ hospitalization: hosp, message: 'Hospitalisation creee' });
  } catch (error) {
    logger.error('createHospitalization error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const updateHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const result = hospitalizationSchema.partial().safeParse(req.body);
    if (!result.success) { res.status(400).json({ message: result.error.errors[0].message }); return; }

    const data: any = { ...result.data };
    if (data.dateEntree) data.dateEntree = new Date(data.dateEntree);
    if (data.dateSortie) data.dateSortie = new Date(data.dateSortie);

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id, { $set: data }, { new: true, runValidators: true }
    ).populate('chirurgienTraitantId', 'firstName lastName').populate('createdBy', 'firstName lastName');

    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }
    res.json({ hospitalization: hosp, message: 'Mise a jour effectuee' });
  } catch (error) {
    logger.error('updateHospitalization error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const deleteHospitalization = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hosp = await Hospitalization.findByIdAndDelete(req.params.id);
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }

    // Supprimer le dossier entier de l'hospitalisation sur le disque
    const hospDir = path.join(UPLOAD_ROOT, req.params.id);
    if (fs.existsSync(hospDir)) {
      fs.rmSync(hospDir, { recursive: true, force: true });
    }

    res.json({ message: 'Hospitalisation supprimee' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SUIVI JOURNALIER
// ─────────────────────────────────────────────────────────────────────────────
export const addDailyFollowup = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { date, notes, evolution } = req.body;
    if (!date || !notes) { res.status(400).json({ message: 'Date et notes requis' }); return; }

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $push: { dailyFollowups: { date: new Date(date), notes, evolution, createdBy: req.user!._id } } },
      { new: true }
    );
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }
    res.json({ hospitalization: hosp, message: 'Suivi ajoute' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

export const deleteDailyFollowup = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $pull: { dailyFollowups: { _id: req.params.followupId } } },
      { new: true }
    );
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }
    res.json({ message: 'Suivi supprime' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPLOAD — fichier unique (rétrocompatibilité)
// ─────────────────────────────────────────────────────────────────────────────
export const uploadImagingFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) { res.status(400).json({ message: 'Aucun fichier recu' }); return; }

    const { imagingType, notes } = req.body;
    if (!VALID_IMAGING_TYPES.includes(imagingType)) {
      fs.unlinkSync(req.file.path);
      res.status(400).json({ message: "Type d'imagerie invalide" });
      return;
    }

    const fileEntry = {
      fileId: uuidv4(), filePath: req.file.path,
      originalName: req.file.originalname, fileType: req.file.mimetype,
      uploadedAt: new Date(), notes: notes || '',
    };

    const hosp = await Hospitalization.findByIdAndUpdate(
      req.params.id,
      { $push: { [`bilanMorphologique.${imagingType}`]: fileEntry } },
      { new: true }
    );
    if (!hosp) { fs.unlinkSync(req.file.path); res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }

    res.json({ message: 'Fichier uploade', file: fileEntry, hospitalization: hosp });
  } catch (error) {
    logger.error('uploadImagingFile error:', error);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// UPLOAD — dossier DICOM complet (série)
//
// POST /api/hospitalizations/:id/imaging-series
// Body (multipart/form-data):
//   - files[]         : N fichiers DICOM (via input[webkitdirectory] ou multiple)
//   - imagingType     : radiographie | echographie | scanner | irm
//   - seriesLabel     : ex "CT Thorax 28/04/2026"
//   - notes           : optionnel
//
// Stockage sur disque :
//   uploads/hospitalization/{hospId}/{imagingType}/{seriesId}/1-001.dcm
//   uploads/hospitalization/{hospId}/{imagingType}/{seriesId}/1-002.dcm
//   ...
// ─────────────────────────────────────────────────────────────────────────────
export const uploadDicomSeries = async (req: AuthRequest, res: Response): Promise<void> => {
  const uploadedFiles: string[] = []; // pour rollback en cas d'erreur

  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ message: 'Aucun fichier recu' });
      return;
    }

    const { imagingType, seriesLabel, notes } = req.body;
    if (!VALID_IMAGING_TYPES.includes(imagingType)) {
      // Nettoyer les fichiers temporaires
      files.forEach(f => { try { fs.unlinkSync(f.path); } catch (_) {} });
      res.status(400).json({ message: "Type d'imagerie invalide" });
      return;
    }

    const hospId    = req.params.id;
    const seriesId  = uuidv4();
    const modality  = MODALITY_MAP[imagingType as ImagingType];

    // Créer le dossier de destination
    // Structure : uploads/hospitalization/{hospId}/{imagingType}/{seriesId}/
    const seriesDir = path.join(UPLOAD_ROOT, hospId, imagingType, seriesId);
    fs.mkdirSync(seriesDir, { recursive: true });

    // Trier les fichiers par nom (ordre naturel : 1-001.dcm, 1-002.dcm …)
    const sortedFiles = [...files].sort((a, b) =>
      a.originalname.localeCompare(b.originalname, undefined, { numeric: true, sensitivity: 'base' })
    );

    // Déplacer chaque fichier de _tmp/ vers seriesDir/
    const fileEntries = [];
    for (const f of sortedFiles) {
      const dest = path.join(seriesDir, f.originalname);
      uploadedFiles.push(dest);

      // Si le fichier existe déjà dans dest (doublon de nom), on suffixe
      const finalDest = fs.existsSync(dest)
        ? path.join(seriesDir, `${Date.now()}-${f.originalname}`)
        : dest;

      fs.renameSync(f.path, finalDest);

      fileEntries.push({
        fileId:       uuidv4(),
        filePath:     finalDest.replace(/\\/g, '/'),   // normaliser les slashes
        originalName: f.originalname,
        fileType:     f.mimetype || 'application/dicom',
        uploadedAt:   new Date(),
        notes:        '',
      });
    }

    // Construire l'objet série
    const seriesEntry = {
      seriesId,
      seriesLabel: seriesLabel || `${modality} — ${new Date().toLocaleDateString('fr-FR')}`,
      modality,
      imagingType,
      folderPath: seriesDir.replace(/\\/g, '/'),
      files: fileEntries,
      frameCount: fileEntries.length,
      uploadedAt: new Date(),
      notes: notes || '',
    };

    // Sauvegarder en base
    const hosp = await Hospitalization.findByIdAndUpdate(
      hospId,
      { $push: { 'bilanMorphologique.series': seriesEntry } },
      { new: true }
    );

    if (!hosp) {
      // Rollback
      try { fs.rmSync(seriesDir, { recursive: true, force: true }); } catch (_) {}
      res.status(404).json({ message: 'Hospitalisation introuvable' });
      return;
    }

    logger.info(`DICOM series uploaded: ${seriesId} — ${fileEntries.length} files — ${seriesDir}`);

    res.json({
      message: `Serie DICOM uploadee : ${fileEntries.length} fichier(s)`,
      series: seriesEntry,
      hospitalization: hosp,
    });

  } catch (error) {
    logger.error('uploadDicomSeries error:', error);
    // Nettoyer les fichiers déplacés
    uploadedFiles.forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
    res.status(500).json({ message: "Erreur lors de l'upload de la serie DICOM" });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE — supprimer une série DICOM entière
// DELETE /api/hospitalizations/:id/imaging-series/:seriesId
// ─────────────────────────────────────────────────────────────────────────────
export const deleteDicomSeries = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, seriesId } = req.params;

    const hosp = await Hospitalization.findById(id);
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }

    const series = hosp.bilanMorphologique?.series || [];
    const target = series.find((s: any) => s.seriesId === seriesId);

    if (target) {
      // Supprimer le dossier sur disque
      const folderPath = (target as any).folderPath;
      if (folderPath && fs.existsSync(folderPath)) {
        fs.rmSync(folderPath, { recursive: true, force: true });
      }
    }

    await Hospitalization.findByIdAndUpdate(
      id,
      { $pull: { 'bilanMorphologique.series': { seriesId } } },
      { new: true }
    );

    res.json({ message: 'Serie supprimee' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DELETE — supprimer un fichier unique (ancienne logique)
// ─────────────────────────────────────────────────────────────────────────────
export const deleteImagingFile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, imagingType, fileId } = req.params;
    if (!VALID_IMAGING_TYPES.includes(imagingType as any)) {
      res.status(400).json({ message: "Type d'imagerie invalide" });
      return;
    }

    const hosp = await Hospitalization.findById(id);
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }

    const files: any[] = (hosp.bilanMorphologique as any)?.[imagingType] || [];
    const f = files.find((x: any) => x.fileId === fileId);
    if (f?.filePath && fs.existsSync(f.filePath)) { fs.unlinkSync(f.filePath); }

    await Hospitalization.findByIdAndUpdate(
      id,
      { $pull: { [`bilanMorphologique.${imagingType}`]: { fileId } } },
      { new: true }
    );
    res.json({ message: 'Fichier supprime' });
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur' });
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// DOWNLOAD — télécharger une série DICOM complète sous forme de .zip
// GET /api/hospitalizations/:id/imaging-series/:seriesId/download
// ─────────────────────────────────────────────────────────────────────────────
export const downloadDicomSeries = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, seriesId } = req.params;

    const hosp = await Hospitalization.findById(id);
    if (!hosp) { res.status(404).json({ message: 'Hospitalisation introuvable' }); return; }

    const seriesList = hosp.bilanMorphologique?.series || [];
    const target = (seriesList as any[]).find((s: any) => s.seriesId === seriesId);

    if (!target) { res.status(404).json({ message: 'Série introuvable' }); return; }

    const folderPath = target.folderPath as string;
    if (!folderPath || !fs.existsSync(folderPath)) {
      res.status(404).json({ message: 'Dossier introuvable sur le disque' });
      return;
    }

    // Try to use archiver for zip download; install with: npm install archiver @types/archiver
    let archiverMod: any;
    try { archiverMod = require('archiver'); } catch (_) { archiverMod = null; }

    if (!archiverMod) {
      res.status(501).json({
        message: 'Module archiver non installé. Exécutez: npm install archiver @types/archiver dans le dossier backend',
        folderPath,
      });
      return;
    }

    const seriesLabel = (target.seriesLabel as string) || seriesId;
    const safeLabel   = seriesLabel.replace(/[^a-zA-Z0-9_\-\. ]/g, '_');
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${safeLabel}.zip"`);

    const archive = archiverMod('zip', { zlib: { level: 6 } });
    archive.on('error', (err: Error) => {
      logger.error('Archive error:', err);
      if (!res.headersSent) res.status(500).end();
    });
    archive.pipe(res);
    archive.directory(folderPath, safeLabel);
    await archive.finalize();

  } catch (error) {
    logger.error('downloadDicomSeries error:', error);
    if (!res.headersSent) res.status(500).json({ message: 'Erreur lors du téléchargement de la série' });
  }
};

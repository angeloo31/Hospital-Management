import mongoose, { Document, Schema } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// ── Bilan Biologique ──────────────────────────────────────────────────────────
export interface IFns {
  gb?: number; gr?: number; hb?: number; ht?: number;
  vgm?: number; tcmh?: number; ccmh?: number; plq?: number;
}
export interface IFormuleLeuco {
  neutrophiles?: number; lymphocytes?: number; monocytes?: number;
  eosinophiles?: number; basophiles?: number;
}
export interface IBilanBiologique {
  uree?: number; creatinine?: number;
  positif?: string; negatif?: string;
  fns?: IFns; formuleLeuco?: IFormuleLeuco; autresExamens?: string;
}

// ── Imaging ───────────────────────────────────────────────────────────────────

/** Un seul fichier (ancienne logique, conservée pour compatibilité) */
export interface IImagingFile {
  fileId: string;
  filePath: string;
  originalName: string;
  fileType: string;
  uploadedAt: Date;
  notes?: string;
}

/**
 * Une série DICOM = un dossier entier d'une acquisition.
 * Peut contenir 1 fichier (radio simple) ou N fichiers (CT 200 coupes).
 * Le viewer les affichera en cine-loop si N > 1.
 */
export interface IDicomSeries {
  seriesId: string;           // UUID unique de la série
  seriesLabel: string;        // ex: "CT Thorax 28/04/2026" ou nom du dossier
  modality: string;           // RX | US | CT | MR | …
  imagingType: string;        // radiographie | echographie | scanner | irm
  folderPath: string;         // chemin du dossier sur disque
  files: IImagingFile[];      // liste ordonnée des fichiers (triés par nom)
  frameCount: number;         // nombre total de fichiers (coupes)
  uploadedAt: Date;
  notes?: string;
}

export interface IBilanMorphologique {
  // Ancienne logique fichier unique (rétrocompat)
  radiographie?: IImagingFile[];
  echographie?: IImagingFile[];
  scanner?: IImagingFile[];
  irm?: IImagingFile[];

  // Nouvelle logique séries DICOM (dossiers entiers)
  series?: IDicomSeries[];
}

// ── Protocole Opératoire ──────────────────────────────────────────────────────
export interface IProtocoleOperatoire {
  nomOperateur?: string; aide?: string; anesthesistes?: string;
  diagnosticOperatoire?: string; contenuProtocole?: string;
}

// ── Suivi journalier ──────────────────────────────────────────────────────────
export interface IDailyFollowup {
  date: Date; notes: string; evolution?: string; createdBy?: string;
}

// ── Examen Clinique ───────────────────────────────────────────────────────────
export interface IExamenClinique {
  etatGeneral?: string; appareilCardioRespiratoire?: string;
  histoireMaladie?: string; appareilGenitoUrinaire?: string;
  systemeNerveux?: string; appareilDigestif?: string; autresSystemes?: string;
}

// ── Dossier principal ─────────────────────────────────────────────────────────
export interface IHospitalization extends Document<string> {
  _id: string;
  patientId: string;
  annee?: string; dossierN?: string; noBilletSalle?: string; noLit?: string;
  groupage?: string; rh?: string; profession?: string;
  dateEntree?: Date; dateSortie?: Date;
  transfert?: string; deces?: string; motifAdmission?: string; diagnostic?: string;
  chirurgienTraitantId?: string; chirurgienTraitantNom?: string;
  examenClinique?: IExamenClinique;
  motifHospitalisation?: string; histoireMaladie?: string;
  antecedentsMedicaux?: string; antecedentsChirurgicaux?: string; allergies?: string;
  bilanBiologique?: IBilanBiologique;
  bilanMorphologique?: IBilanMorphologique;
  protocoleOperatoire?: IProtocoleOperatoire;
  dailyFollowups?: IDailyFollowup[];
  createdBy: string;
  createdAt: Date; updatedAt: Date;
}

// ── Schemas Mongoose ──────────────────────────────────────────────────────────
const FnsSchema = new Schema<IFns>({
  gb: Number, gr: Number, hb: Number, ht: Number,
  vgm: Number, tcmh: Number, ccmh: Number, plq: Number,
}, { _id: false });

const FormuleLeucoSchema = new Schema<IFormuleLeuco>({
  neutrophiles: Number, lymphocytes: Number, monocytes: Number,
  eosinophiles: Number, basophiles: Number,
}, { _id: false });

const BilanBiologiqueSchema = new Schema<IBilanBiologique>({
  uree: Number, creatinine: Number, positif: String, negatif: String,
  fns: FnsSchema, formuleLeuco: FormuleLeucoSchema, autresExamens: String,
}, { _id: false });

const ImagingFileSchema = new Schema<IImagingFile>({
  fileId: String, filePath: String, originalName: String,
  fileType: String, uploadedAt: { type: Date, default: Date.now }, notes: String,
}, { _id: false });

/** Schéma d'une série DICOM complète */
const DicomSeriesSchema = new Schema<IDicomSeries>({
  seriesId:    { type: String, required: true },
  seriesLabel: { type: String, required: true },
  modality:    { type: String, required: true },
  imagingType: { type: String, required: true },
  folderPath:  { type: String, required: true },
  files:       [ImagingFileSchema],
  frameCount:  { type: Number, default: 0 },
  uploadedAt:  { type: Date, default: Date.now },
  notes:       String,
}, { _id: false });

const BilanMorphologiqueSchema = new Schema<IBilanMorphologique>({
  radiographie: [ImagingFileSchema],
  echographie:  [ImagingFileSchema],
  scanner:      [ImagingFileSchema],
  irm:          [ImagingFileSchema],
  series:       [DicomSeriesSchema],   // <-- nouvelle logique dossiers
}, { _id: false });

const ProtocoleOperatoireSchema = new Schema<IProtocoleOperatoire>({
  nomOperateur: String, aide: String, anesthesistes: String,
  diagnosticOperatoire: String, contenuProtocole: String,
}, { _id: false });

const DailyFollowupSchema = new Schema<IDailyFollowup>({
  date: { type: Date, required: true }, notes: { type: String, required: true },
  evolution: String, createdBy: String,
});

const ExamenCliniqueSchema = new Schema<IExamenClinique>({
  etatGeneral: String, appareilCardioRespiratoire: String, histoireMaladie: String,
  appareilGenitoUrinaire: String, systemeNerveux: String,
  appareilDigestif: String, autresSystemes: String,
}, { _id: false });

const HospitalizationSchema = new Schema<IHospitalization>(
  {
    _id: { type: String, default: () => uuidv4() },
    patientId: { type: String, ref: 'Patient', required: true },
    annee: String, dossierN: String, noBilletSalle: String, noLit: String,
    groupage: String, rh: String, profession: String,
    dateEntree: Date, dateSortie: Date,
    transfert: String, deces: String, motifAdmission: String, diagnostic: String,
    chirurgienTraitantId: { type: String, ref: 'User' },
    chirurgienTraitantNom: String,
    examenClinique: ExamenCliniqueSchema,
    motifHospitalisation: String, histoireMaladie: String,
    antecedentsMedicaux: String, antecedentsChirurgicaux: String, allergies: String,
    bilanBiologique: BilanBiologiqueSchema,
    bilanMorphologique: BilanMorphologiqueSchema,
    protocoleOperatoire: ProtocoleOperatoireSchema,
    dailyFollowups: [DailyFollowupSchema],
    createdBy: { type: String, ref: 'User', required: true },
  },
  { timestamps: true }
);

HospitalizationSchema.index({ patientId: 1, createdAt: -1 });

const Hospitalization = mongoose.model<IHospitalization>('Hospitalization', HospitalizationSchema);
export default Hospitalization;

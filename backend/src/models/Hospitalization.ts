import mongoose, { Document, Schema } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

// ── Bilan Biologique ──────────────────────────────────────────────────────────
export interface IFns {
  gb?: number;     // /mm³
  gr?: number;     // M/mm³
  hb?: number;     // g/dL
  ht?: number;     // %
  vgm?: number;    // fL
  tcmh?: number;   // pg
  ccmh?: number;   // g/dL
  plq?: number;    // /mm³
}

export interface IFormuleLeuco {
  neutrophiles?: number;    // %
  lymphocytes?: number;     // %
  monocytes?: number;       // %
  eosinophiles?: number;    // %
  basophiles?: number;      // %
}

export interface IBilanBiologique {
  uree?: number;
  creatinine?: number;
  positif?: string;   // sérologie etc.
  negatif?: string;
  fns?: IFns;
  formuleLeuco?: IFormuleLeuco;
  autresExamens?: string;
}

// ── Imaging (Bilan Morphologique) ─────────────────────────────────────────────
export interface IImagingFile {
  fileId: string;       // référence au MedicalDocument._id
  filePath: string;
  originalName: string;
  fileType: string;
  uploadedAt: Date;
  notes?: string;
}

export interface IBilanMorphologique {
  radiographie?: IImagingFile[];
  echographie?: IImagingFile[];
  scanner?: IImagingFile[];
  irm?: IImagingFile[];
}

// ── Protocole Opératoire ─────────────────────────────────────────────────────
export interface IProtocoleOperatoire {
  nomOperateur?: string;
  aide?: string;
  anesthesistes?: string;
  diagnosticOperatoire?: string;
  contenuProtocole?: string;  // texte libre multi-lignes
}

// ── Suivi journalier ──────────────────────────────────────────────────────────
export interface IDailyFollowup {
  date: Date;
  notes: string;
  evolution?: string;
  createdBy?: string;
}

// ── Examen Clinique ───────────────────────────────────────────────────────────
export interface IExamenClinique {
  etatGeneral?: string;
  appareilCardioRespiratoire?: string;
  histoireMaladie?: string;   // mis ici pour alignement image 2
  appareilGenitoUrinaire?: string;
  systemeNerveux?: string;
  appareilDigestif?: string;
  autresSystemes?: string;
}

// ── Dossier principal ─────────────────────────────────────────────────────────
export interface IHospitalization extends Document<string> {
  _id: string;
  patientId: string;

  // Page 1 - Infos générales
  annee?: string;
  dossierN?: string;
  noBilletSalle?: string;
  noLit?: string;
  groupage?: string;
  rh?: string;
  profession?: string;
  dateEntree?: Date;
  dateSortie?: Date;
  transfert?: string;
  deces?: string;
  motifAdmission?: string;
  diagnostic?: string;
  chirurgienTraitantId?: string;   // ref User
  chirurgienTraitantNom?: string;  // texte libre si nouveau

  // Page 2 - Examen clinique
  examenClinique?: IExamenClinique;

  // Page 3 - Motif, histoire, antécédents
  motifHospitalisation?: string;
  histoireMaladie?: string;
  antecedentsMedicaux?: string;
  antecedentsChirurgicaux?: string;
  allergies?: string;

  // Page 4 - Bilan biologique
  bilanBiologique?: IBilanBiologique;

  // Page 5 - Bilan morphologique
  bilanMorphologique?: IBilanMorphologique;

  // Page 5 - Protocole opératoire
  protocoleOperatoire?: IProtocoleOperatoire;

  // Page 6 - Contrôle de jour
  dailyFollowups?: IDailyFollowup[];

  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

// ── Schema ────────────────────────────────────────────────────────────────────
const FnsSchema = new Schema<IFns>({
  gb: Number, gr: Number, hb: Number, ht: Number,
  vgm: Number, tcmh: Number, ccmh: Number, plq: Number,
}, { _id: false });

const FormuleLeucoSchema = new Schema<IFormuleLeuco>({
  neutrophiles: Number, lymphocytes: Number, monocytes: Number,
  eosinophiles: Number, basophiles: Number,
}, { _id: false });

const BilanBiologiqueSchema = new Schema<IBilanBiologique>({
  uree: Number,
  creatinine: Number,
  positif: String,
  negatif: String,
  fns: FnsSchema,
  formuleLeuco: FormuleLeucoSchema,
  autresExamens: String,
}, { _id: false });

const ImagingFileSchema = new Schema<IImagingFile>({
  fileId: String,
  filePath: String,
  originalName: String,
  fileType: String,
  uploadedAt: { type: Date, default: Date.now },
  notes: String,
}, { _id: false });

const BilanMorphologiqueSchema = new Schema<IBilanMorphologique>({
  radiographie: [ImagingFileSchema],
  echographie: [ImagingFileSchema],
  scanner: [ImagingFileSchema],
  irm: [ImagingFileSchema],
}, { _id: false });

const ProtocoleOperatoireSchema = new Schema<IProtocoleOperatoire>({
  nomOperateur: String,
  aide: String,
  anesthesistes: String,
  diagnosticOperatoire: String,
  contenuProtocole: String,
}, { _id: false });

const DailyFollowupSchema = new Schema<IDailyFollowup>({
  date: { type: Date, required: true },
  notes: { type: String, required: true },
  evolution: String,
  createdBy: String,
});

const ExamenCliniqueSchema = new Schema<IExamenClinique>({
  etatGeneral: String,
  appareilCardioRespiratoire: String,
  histoireMaladie: String,
  appareilGenitoUrinaire: String,
  systemeNerveux: String,
  appareilDigestif: String,
  autresSystemes: String,
}, { _id: false });

const HospitalizationSchema = new Schema<IHospitalization>(
  {
    _id: { type: String, default: () => uuidv4() },
    patientId: { type: String, ref: 'Patient', required: true },

    // Page 1
    annee: String,
    dossierN: String,
    noBilletSalle: String,
    noLit: String,
    groupage: String,
    rh: String,
    profession: String,
    dateEntree: Date,
    dateSortie: Date,
    transfert: String,
    deces: String,
    motifAdmission: String,
    diagnostic: String,
    chirurgienTraitantId: { type: String, ref: 'User' },
    chirurgienTraitantNom: String,

    // Page 2
    examenClinique: ExamenCliniqueSchema,

    // Page 3
    motifHospitalisation: String,
    histoireMaladie: String,
    antecedentsMedicaux: String,
    antecedentsChirurgicaux: String,
    allergies: String,

    // Page 4
    bilanBiologique: BilanBiologiqueSchema,

    // Page 5
    bilanMorphologique: BilanMorphologiqueSchema,

    // Page 5 - Protocole opératoire
    protocoleOperatoire: ProtocoleOperatoireSchema,

    // Page 6
    dailyFollowups: [DailyFollowupSchema],

    createdBy: { type: String, ref: 'User', required: true },
  },
  { timestamps: true }
);

HospitalizationSchema.index({ patientId: 1, createdAt: -1 });

const Hospitalization = mongoose.model<IHospitalization>('Hospitalization', HospitalizationSchema);
export default Hospitalization;

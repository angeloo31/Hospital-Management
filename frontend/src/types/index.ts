// ===== USER / AUTH TYPES =====
export enum Role {
  ADMIN = 'ADMIN',
  MEDECIN = 'MEDECIN',
  SECRETAIRE = 'SECRETAIRE',
  INFIRMIER = 'INFIRMIER',
}

export enum Grade {
  SENIOR = 'SENIOR',
  JUNIOR = 'JUNIOR',
}

export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  phone?: string;
  isActive: boolean;
  // Medical/Staff specific fields
  grade?: Grade;
  specialite?: string;
  numeroOrdre?: string;
  service?: string;
  codePoste?: string;
  matricule?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// ===== PATIENT TYPES =====
export interface Patient {
  _id: string;
  dossierNumber: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  email?: string;
  address?: string;
  gender: 'M' | 'F';
  bloodGroup?: string;
  notes?: string;
  createdBy: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePatientDto {
  firstName: string;
  lastName: string;
  birthDate: string;
  phone: string;
  gender: 'M' | 'F';
  email?: string;
  address?: string;
  bloodGroup?: string;
  notes?: string;
  service?: string;
}

// ===== SERVICE TYPES =====
export interface Service {
  _id: string;
  nomService: string;
  chefDeServiceId: string | User;
  createdBy?: User | string;
  createdAt: string;
  updatedAt: string;
}

// ===== OPTION TYPES =====
export interface OptionType {
  _id: string;
  category: 'SPECIALITE' | 'SERVICE';
  value: string;
  createdAt: string;
  updatedAt: string;
}

// ===== RENDEZVOUS TYPES =====
export type RdvStatus = 'PLANIFIE' | 'CONFIRME' | 'EN_COURS' | 'TERMINE' | 'ANNULE' | 'ABSENT';

export interface RendezVous {
  _id: string;
  patient: Patient | string;
  medecin: User | string;
  service: Service | string;
  dateTime: string;
  duration: number;
  status: RdvStatus;
  motif: string;
  notes?: string;
  cancelReason?: string;
  createdBy: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRdvDto {
  patient: string;
  medecin: string;
  service: string;
  dateTime: string;
  duration?: number;
  motif: string;
  notes?: string;
  status?: RdvStatus;
}

export interface RdvSuggestion {
  dateTime: string;
  duration: number;
}

// ===== CONSULTATION TYPES =====
export interface Consultation {
  _id: string;
  rendezvous: RendezVous | string;
  patient: Patient | string;
  medecin: User | string;
  diagnosticPrincipal: string;
  examenClinique: string;
  conclusion: string;
  traitementPrescrit?: string;
  recommendations?: string;
  notes?: string;
  createdBy: User | string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateConsultationDto {
  rendezvous: string;
  diagnosticPrincipal: string;
  examenClinique: string;
  conclusion: string;
  traitementPrescrit?: string;
  recommendations?: string;
  notes?: string;
}

// ===== ORDONNANCE TYPES =====
// ... (existing code)

// ===== DOCUMENT TYPES =====
export enum DocumentType {
  RADIO = 'RADIO',
  IRM = 'IRM',
  REPORT = 'REPORT',
  IMAGE = 'IMAGE',
  OTHER = 'OTHER',
}

export interface MedicalDocument {
  _id: string;
  patient: string;
  type: DocumentType;
  fileName: string;
  originalName: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  notes?: string;
  uploadedBy: User | string;
  createdAt: string;
  updatedAt: string;
}
export interface Medication {
  name: string;
  dosage: string;
  duration: string;
  instructions?: string;
}

export interface Ordonnance {
  _id: string;
  consultation: string | Consultation;
  patient: string | Patient;
  medecin: string | User;
  serviceName: string;
  pathologie?: string;
  isUrgent: boolean;
  reposDays?: number;
  nextVisitDate?: string;
  medications: Medication[];
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrdonnanceDto {
  consultation: string;
  patient: string;
  serviceName?: string;
  pathologie?: string;
  isUrgent?: boolean;
  reposDays?: number;
  nextVisitDate?: string;
  medications: Medication[];
  notes?: string;
}

export interface AnalyseRequest {
  _id: string;
  consultation: string | Consultation;
  patient: string | Patient;
  medecin: string | User;
  serviceName: string;
  motifDemande?: string;
  selectedTests: string[];
  otherTests?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAnalyseRequestDto {
  consultation: string;
  patient: string;
  motifDemande?: string;
  selectedTests: string[];
  otherTests?: string;
}


// ===== API RESPONSE TYPES =====
export interface ApiError {
  message: string;
  errors?: Array<{ message: string; path: string[] }>;
  code?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface DashboardStats {
  todayTotal: number;
  todayInProgress: number;
  todayCompleted: number;
  todayPlanned: number;
  totalPatients: number;
}

// ===== STATUS DISPLAY HELPERS =====
export const RdvStatusLabels: Record<RdvStatus, string> = {
  PLANIFIE: 'Planifié',
  CONFIRME: 'Confirmé',
  EN_COURS: 'En cours',
  TERMINE: 'Terminé',
  ANNULE: 'Annulé',
  ABSENT: 'Absent',
};

export const RdvStatusColors: Record<RdvStatus, string> = {
  PLANIFIE: 'bg-blue-100 text-blue-700',
  CONFIRME: 'bg-teal-100 text-teal-700',
  EN_COURS: 'bg-amber-100 text-amber-700',
  TERMINE: 'bg-green-100 text-green-700',
  ANNULE: 'bg-red-100 text-red-700',
  ABSENT: 'bg-gray-100 text-gray-700',
};

export const RoleLabels: Record<Role, string> = {
  ADMIN: 'Administrateur',
  MEDECIN: 'Médecin',
  SECRETAIRE: 'Secrétaire',
  INFIRMIER: 'Infirmier',
};

export const RoleColors: Record<Role, string> = {
  ADMIN: 'bg-red-100 text-red-700',
  MEDECIN: 'bg-blue-100 text-blue-700',
  SECRETAIRE: 'bg-orange-100 text-orange-700',
  INFIRMIER: 'bg-teal-100 text-teal-700',
};

// ===== USER / AUTH TYPES =====
export type Role = 'SENIOR' | 'JUNIOR' | 'SECRETAIRE';

export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  phone?: string;
  isActive: boolean;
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
  createdBy: string;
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
}

// ===== RENDEZVOUS TYPES =====
export type RdvStatus = 'PLANIFIE' | 'CONFIRME' | 'EN_COURS' | 'TERMINE' | 'ANNULE';

export interface RendezVous {
  _id: string;
  patient: Patient | string;
  medecin: User | string;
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
  dateTime: string;
  duration?: number;
  motif: string;
  notes?: string;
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
};

export const RdvStatusColors: Record<RdvStatus, string> = {
  PLANIFIE: 'bg-blue-100 text-blue-700',
  CONFIRME: 'bg-teal-100 text-teal-700',
  EN_COURS: 'bg-amber-100 text-amber-700',
  TERMINE: 'bg-green-100 text-green-700',
  ANNULE: 'bg-red-100 text-red-700',
};

export const RoleLabels: Record<Role, string> = {
  SENIOR: 'Médecin Senior',
  JUNIOR: 'Médecin Junior',
  SECRETAIRE: 'Secrétaire',
};

export const RoleColors: Record<Role, string> = {
  SENIOR: 'bg-purple-100 text-purple-700',
  JUNIOR: 'bg-blue-100 text-blue-700',
  SECRETAIRE: 'bg-orange-100 text-orange-700',
};

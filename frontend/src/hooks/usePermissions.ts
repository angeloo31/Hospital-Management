import { useCallback } from 'react';
import { useAuth } from './useAuth';
import { Role } from '../types';

export const usePermissions = () => {
  const { user, hasRole, isDoctor, isSenior, isSecretaire } = useAuth();

  const canCreateRdv = useCallback(() => hasRole('SENIOR', 'JUNIOR', 'SECRETAIRE'), [hasRole]);
  const canDeleteRdv = useCallback(() => hasRole('SENIOR'), [hasRole]);
  const canAssignRdvToDoctor = useCallback(() => hasRole('SENIOR', 'SECRETAIRE'), [hasRole]);
  const canViewConsultations = useCallback(() => hasRole('SENIOR', 'JUNIOR'), [hasRole]);
  const canCreateConsultations = useCallback(() => hasRole('SENIOR', 'JUNIOR'), [hasRole]);
  const canDeletePatient = useCallback(() => hasRole('SENIOR'), [hasRole]);
  const canViewMedicalNotes = useCallback(() => hasRole('SENIOR', 'JUNIOR'), [hasRole]);
  const canManageUsers = useCallback(() => hasRole('SENIOR'), [hasRole]);

  const canEditRdv = useCallback(
    (medecinId?: string) => {
      if (hasRole('SENIOR', 'SECRETAIRE')) return true;
      // JUNIOR can edit only their own
      if (hasRole('JUNIOR') && medecinId && user?._id === medecinId) return true;
      return false;
    },
    [hasRole, user]
  );

  const canEditConsultation = useCallback(
    (medecinId?: string) => {
      if (hasRole('SENIOR')) return true;
      if (hasRole('JUNIOR') && medecinId && user?._id === medecinId) return true;
      return false;
    },
    [hasRole, user]
  );

  const getRoleLabel = useCallback((role: Role): string => {
    const labels: Record<Role, string> = {
      SENIOR: 'Médecin Senior',
      JUNIOR: 'Médecin Junior',
      SECRETAIRE: 'Secrétaire',
    };
    return labels[role] || role;
  }, []);

  return {
    isDoctor,
    isSenior,
    isSecretaire,
    hasRole,
    canCreateRdv,
    canDeleteRdv,
    canAssignRdvToDoctor,
    canViewConsultations,
    canCreateConsultations,
    canDeletePatient,
    canViewMedicalNotes,
    canManageUsers,
    canEditRdv,
    canEditConsultation,
    getRoleLabel,
  };
};

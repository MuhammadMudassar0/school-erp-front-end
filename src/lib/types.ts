export type AdmissionStatus = 'APPLIED' | 'WAITLISTED' | 'OFFERED' | 'ENROLLED' | 'REJECTED';

export type Quota = 'GENERAL' | 'EWS' | 'DG';

export interface Applicant {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  classAppliedFor: string;
  guardianName: string;
  guardianPhone: string;
  quota: Quota;
}

export interface Admission {
  id: string;
  tenantId: string;
  status: AdmissionStatus;
  applicant: Applicant;
  createdAt: string;
}

export interface CreateAdmissionInput {
  tenantId: string;
  applicant: Omit<Applicant, 'quota'> & { quota?: Quota };
}

export const ADMISSION_TRANSITIONS: Record<AdmissionStatus, AdmissionStatus[]> = {
  APPLIED: ['WAITLISTED', 'OFFERED', 'REJECTED'],
  WAITLISTED: ['OFFERED', 'REJECTED'],
  OFFERED: ['ENROLLED', 'REJECTED'],
  ENROLLED: [],
  REJECTED: [],
};

export type StudentStatus = 'ACTIVE' | 'GRADUATED' | 'TRANSFERRED_OUT';

export interface Student {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  classLabel: string;
  section: string | null;
  guardianName: string;
  guardianPhone: string;
  status: StudentStatus;
  createdAt: string;
}

export interface CreateStudentInput {
  tenantId: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  classLabel: string;
  section?: string;
  guardianName: string;
  guardianPhone: string;
}

export interface PromoteStudentInput {
  classLabel: string;
  section?: string;
}

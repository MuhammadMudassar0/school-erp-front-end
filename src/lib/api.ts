import type {
  Admission,
  AdmissionStatus,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummary,
  CreateAdmissionInput,
  CreateExamInput,
  CreateFeeInvoiceInput,
  CreateStudentInput,
  Exam,
  ExamRankListEntry,
  ExamResult,
  ExamResultWithExam,
  FeeDefaulter,
  FeeInvoice,
  FeeInvoiceStatus,
  FeePayment,
  MarkAttendanceInput,
  MarkBulkAttendanceInput,
  Notification,
  NotificationChannel,
  NotificationStatus,
  PromoteStudentInput,
  RecordPaymentInput,
  RecordResultInput,
  SendNotificationInput,
  Student,
  StudentStatus,
  UpdateDeliveryStatusInput,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => null);
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message ?? `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

function buildQuery(params: Record<string, string | undefined>): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) query.set(key, value);
  }
  const qs = query.toString();
  return qs ? `?${qs}` : '';
}

export const admissionsApi = {
  list: (tenantId: string, status?: AdmissionStatus) =>
    request<Admission[]>(`/admissions${buildQuery({ tenantId, status })}`),
  get: (id: string) => request<Admission>(`/admissions/${id}`),
  create: (input: CreateAdmissionInput) =>
    request<Admission>('/admissions', { method: 'POST', body: JSON.stringify(input) }),
  updateStatus: (id: string, status: AdmissionStatus) =>
    request<Admission>(`/admissions/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};

export const studentsApi = {
  list: (tenantId: string, classLabel?: string, status?: StudentStatus) =>
    request<Student[]>(`/sis/students${buildQuery({ tenantId, classLabel, status })}`),
  get: (id: string) => request<Student>(`/sis/students/${id}`),
  create: (input: CreateStudentInput) =>
    request<Student>('/sis/students', { method: 'POST', body: JSON.stringify(input) }),
  promote: (id: string, input: PromoteStudentInput) =>
    request<Student>(`/sis/students/${id}/promote`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  graduate: (id: string) =>
    request<Student>(`/sis/students/${id}/graduate`, { method: 'PATCH' }),
  transferOut: (id: string) =>
    request<Student>(`/sis/students/${id}/transfer-out`, { method: 'PATCH' }),
};

export const attendanceApi = {
  list: (
    tenantId: string,
    filters?: { studentId?: string; status?: AttendanceStatus; from?: string; to?: string },
  ) =>
    request<AttendanceRecord[]>(`/attendance${buildQuery({ tenantId, ...filters })}`),
  get: (id: string) => request<AttendanceRecord>(`/attendance/${id}`),
  mark: (input: MarkAttendanceInput) =>
    request<AttendanceRecord>('/attendance', { method: 'POST', body: JSON.stringify(input) }),
  markBulk: (input: MarkBulkAttendanceInput) =>
    request<AttendanceRecord[]>('/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  summary: (tenantId: string, studentId: string) =>
    request<AttendanceSummary>(`/attendance/summary${buildQuery({ tenantId, studentId })}`),
};

export const feesApi = {
  list: (tenantId: string, filters?: { studentId?: string; status?: FeeInvoiceStatus }) =>
    request<FeeInvoice[]>(`/fees/invoices${buildQuery({ tenantId, ...filters })}`),
  get: (id: string) => request<FeeInvoice>(`/fees/invoices/${id}`),
  create: (input: CreateFeeInvoiceInput) =>
    request<FeeInvoice>('/fees/invoices', { method: 'POST', body: JSON.stringify(input) }),
  recordPayment: (invoiceId: string, input: RecordPaymentInput) =>
    request<FeePayment>(`/fees/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  listDefaulters: (tenantId: string) =>
    request<FeeDefaulter[]>(`/fees/invoices/defaulters${buildQuery({ tenantId })}`),
};

export const examsApi = {
  list: (tenantId: string) => request<Exam[]>(`/exams${buildQuery({ tenantId })}`),
  get: (id: string) => request<Exam>(`/exams/${id}`),
  create: (input: CreateExamInput) =>
    request<Exam>('/exams', { method: 'POST', body: JSON.stringify(input) }),
  recordResult: (examId: string, input: RecordResultInput) =>
    request<ExamResult>(`/exams/${examId}/results`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  rankList: (examId: string) => request<ExamRankListEntry[]>(`/exams/${examId}/rank-list`),
  resultsForStudent: (tenantId: string, studentId: string) =>
    request<ExamResultWithExam[]>(`/exams/results${buildQuery({ tenantId, studentId })}`),
};

export const notificationsApi = {
  list: (
    tenantId: string,
    filters?: { recipientPhone?: string; channel?: NotificationChannel; status?: NotificationStatus },
  ) => request<Notification[]>(`/notifications${buildQuery({ tenantId, ...filters })}`),
  get: (id: string) => request<Notification>(`/notifications/${id}`),
  send: (input: SendNotificationInput) =>
    request<Notification>('/notifications', { method: 'POST', body: JSON.stringify(input) }),
  retry: (id: string) => request<Notification>(`/notifications/${id}/retry`, { method: 'POST' }),
  updateDeliveryStatus: (id: string, input: UpdateDeliveryStatusInput) =>
    request<Notification>(`/notifications/${id}/delivery-status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};

import type {
  Admission,
  AdmissionStatus,
  AllocateRoomInput,
  AssignTeacherInput,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceSummary,
  AuthTokens,
  Book,
  BookCheckout,
  CheckoutBookInput,
  ClassTeacherAssignment,
  ComplianceFiling,
  ComplianceFilingStatus,
  CreateAdmissionInput,
  CreateBookInput,
  CreateExamInput,
  CreateFeeInvoiceInput,
  CreateFilingInput,
  CreateItemInput,
  CreateRoomInput,
  CreateRouteInput,
  CreateStaffInput,
  CreateStudentInput,
  CreateSubjectInput,
  CreateVehicleInput,
  Exam,
  ExamRankListEntry,
  ExamResult,
  ExamResultWithExam,
  FeeDefaulter,
  FeeInvoice,
  FeeInvoiceStatus,
  FeePayment,
  InventoryItem,
  LoginInput,
  MarkAttendanceInput,
  MarkBulkAttendanceInput,
  Notification,
  NotificationChannel,
  NotificationStatus,
  PromoteStudentInput,
  RecordPaymentInput,
  RecordResultInput,
  RecordStockMovementInput,
  RegisterInput,
  Room,
  RoomAllocation,
  Route,
  SendNotificationInput,
  StaffMember,
  StaffStatus,
  StockMovement,
  Student,
  StudentStatus,
  Subject,
  UpdateDeliveryStatusInput,
  UpdateFilingStatusInput,
  User,
  Vehicle,
} from './types';
import { clearToken, getToken } from './auth-token';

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
  const token = getToken();
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init?.headers,
    },
  });

  if (!res.ok) {
    if (res.status === 401) {
      // The token is missing, invalid, or expired — there's no refresh flow,
      // so the only recovery is signing in again.
      clearToken();
    }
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

export const authApi = {
  login: (input: LoginInput) =>
    request<AuthTokens>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
  register: (input: RegisterInput) =>
    request<AuthTokens>('/auth/register', { method: 'POST', body: JSON.stringify(input) }),
  me: () => request<User>('/auth/me'),
};

export const admissionsApi = {
  list: (status?: AdmissionStatus) => request<Admission[]>(`/admissions${buildQuery({ status })}`),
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
  list: (classLabel?: string, status?: StudentStatus) =>
    request<Student[]>(`/sis/students${buildQuery({ classLabel, status })}`),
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

export const subjectsApi = {
  list: (classLabel?: string) => request<Subject[]>(`/subjects${buildQuery({ classLabel })}`),
  create: (input: CreateSubjectInput) =>
    request<Subject>('/subjects', { method: 'POST', body: JSON.stringify(input) }),
  assignTeacher: (input: AssignTeacherInput) =>
    request<ClassTeacherAssignment>('/subjects/assignments', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  listAssignments: (filters?: { teacherId?: string; classLabel?: string }) =>
    request<ClassTeacherAssignment[]>(`/subjects/assignments/list${buildQuery({ ...filters })}`),
};

export const attendanceApi = {
  list: (filters?: { studentId?: string; subjectId?: string; status?: AttendanceStatus; from?: string; to?: string }) =>
    request<AttendanceRecord[]>(`/attendance${buildQuery({ ...filters })}`),
  get: (id: string) => request<AttendanceRecord>(`/attendance/${id}`),
  mark: (input: MarkAttendanceInput) =>
    request<AttendanceRecord>('/attendance', { method: 'POST', body: JSON.stringify(input) }),
  markBulk: (input: MarkBulkAttendanceInput) =>
    request<AttendanceRecord[]>('/attendance/bulk', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  summary: (studentId?: string, subjectId?: string) =>
    request<AttendanceSummary>(`/attendance/summary${buildQuery({ studentId, subjectId })}`),
};

export const feesApi = {
  list: (filters?: { studentId?: string; status?: FeeInvoiceStatus }) =>
    request<FeeInvoice[]>(`/fees/invoices${buildQuery({ ...filters })}`),
  get: (id: string) => request<FeeInvoice>(`/fees/invoices/${id}`),
  create: (input: CreateFeeInvoiceInput) =>
    request<FeeInvoice>('/fees/invoices', { method: 'POST', body: JSON.stringify(input) }),
  recordPayment: (invoiceId: string, input: RecordPaymentInput) =>
    request<FeePayment>(`/fees/invoices/${invoiceId}/payments`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  listDefaulters: () => request<FeeDefaulter[]>('/fees/invoices/defaulters'),
};

export const examsApi = {
  list: () => request<Exam[]>('/exams'),
  get: (id: string) => request<Exam>(`/exams/${id}`),
  create: (input: CreateExamInput) =>
    request<Exam>('/exams', { method: 'POST', body: JSON.stringify(input) }),
  recordResult: (examId: string, input: RecordResultInput) =>
    request<ExamResult>(`/exams/${examId}/results`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  rankList: (examId: string) => request<ExamRankListEntry[]>(`/exams/${examId}/rank-list`),
  resultsForStudent: (studentId?: string) =>
    request<ExamResultWithExam[]>(`/exams/results${buildQuery({ studentId })}`),
};

export const notificationsApi = {
  list: (filters?: { recipientPhone?: string; channel?: NotificationChannel; status?: NotificationStatus }) =>
    request<Notification[]>(`/notifications${buildQuery({ ...filters })}`),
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

export const hrApi = {
  list: (filters?: { department?: string; status?: StaffStatus }) =>
    request<StaffMember[]>(`/hr/staff${buildQuery({ ...filters })}`),
  get: (id: string) => request<StaffMember>(`/hr/staff/${id}`),
  create: (input: CreateStaffInput) =>
    request<StaffMember>('/hr/staff', { method: 'POST', body: JSON.stringify(input) }),
  updateStatus: (id: string, status: StaffStatus) =>
    request<StaffMember>(`/hr/staff/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};

export const libraryApi = {
  listBooks: () => request<Book[]>('/library/books'),
  getBook: (id: string) => request<Book>(`/library/books/${id}`),
  createBook: (input: CreateBookInput) =>
    request<Book>('/library/books', { method: 'POST', body: JSON.stringify(input) }),
  checkout: (input: CheckoutBookInput) =>
    request<BookCheckout>('/library/checkouts', { method: 'POST', body: JSON.stringify(input) }),
  returnBook: (checkoutId: string) =>
    request<BookCheckout>(`/library/checkouts/${checkoutId}/return`, { method: 'POST' }),
  listCheckouts: (filters?: { studentId?: string; bookId?: string }) =>
    request<BookCheckout[]>(`/library/checkouts${buildQuery({ ...filters })}`),
};

export const transportApi = {
  listRoutes: () => request<Route[]>('/transport/routes'),
  getRoute: (id: string) => request<Route>(`/transport/routes/${id}`),
  createRoute: (input: CreateRouteInput) =>
    request<Route>('/transport/routes', { method: 'POST', body: JSON.stringify(input) }),
  listVehicles: () => request<Vehicle[]>('/transport/vehicles'),
  createVehicle: (input: CreateVehicleInput) =>
    request<Vehicle>('/transport/vehicles', { method: 'POST', body: JSON.stringify(input) }),
};

export const hostelApi = {
  listRooms: () => request<Room[]>('/hostel/rooms'),
  getRoom: (id: string) => request<Room>(`/hostel/rooms/${id}`),
  createRoom: (input: CreateRoomInput) =>
    request<Room>('/hostel/rooms', { method: 'POST', body: JSON.stringify(input) }),
  allocate: (input: AllocateRoomInput) =>
    request<RoomAllocation>('/hostel/allocations', { method: 'POST', body: JSON.stringify(input) }),
  vacate: (allocationId: string) =>
    request<RoomAllocation>(`/hostel/allocations/${allocationId}/vacate`, { method: 'POST' }),
  listAllocations: (filters?: { studentId?: string; roomId?: string }) =>
    request<RoomAllocation[]>(`/hostel/allocations${buildQuery({ ...filters })}`),
};

export const inventoryApi = {
  list: (category?: string) => request<InventoryItem[]>(`/inventory/items${buildQuery({ category })}`),
  get: (id: string) => request<InventoryItem>(`/inventory/items/${id}`),
  create: (input: CreateItemInput) =>
    request<InventoryItem>('/inventory/items', { method: 'POST', body: JSON.stringify(input) }),
  recordMovement: (itemId: string, input: RecordStockMovementInput) =>
    request<StockMovement>(`/inventory/items/${itemId}/movements`, {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  listMovements: (itemId: string) => request<StockMovement[]>(`/inventory/items/${itemId}/movements`),
};

export const complianceApi = {
  list: (filters?: { province?: string; status?: ComplianceFilingStatus }) =>
    request<ComplianceFiling[]>(`/compliance/filings${buildQuery({ ...filters })}`),
  get: (id: string) => request<ComplianceFiling>(`/compliance/filings/${id}`),
  create: (input: CreateFilingInput) =>
    request<ComplianceFiling>('/compliance/filings', { method: 'POST', body: JSON.stringify(input) }),
  updateStatus: (id: string, input: UpdateFilingStatusInput) =>
    request<ComplianceFiling>(`/compliance/filings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
};

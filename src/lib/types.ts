export type UserRole =
  | 'SUPER_ADMIN'
  | 'TRUST_ADMIN'
  | 'CAMPUS_ADMIN'
  | 'PRINCIPAL'
  | 'TEACHER'
  | 'ACCOUNTANT'
  | 'PARENT'
  | 'STUDENT';

export interface User {
  id: string;
  tenantId: string;
  email: string;
  phone: string | null;
  role: UserRole;
  // Set only for STUDENT/PARENT: the student record(s) this account may see.
  // null for every other role (not self-service scoped).
  linkedStudentIds: string[] | null;
}

export interface AuthTokens {
  accessToken: string;
  expiresIn: number;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  tenantId: string;
  email: string;
  password: string;
  role: UserRole;
  phone?: string;
  // STUDENT only: links this login to an existing Student record.
  studentId?: string;
  // PARENT only: links this login to one or more existing Student records.
  childStudentIds?: string[];
}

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

export interface Subject {
  id: string;
  tenantId: string;
  name: string;
  classLabel: string;
  createdAt: string;
}

export interface CreateSubjectInput {
  name: string;
  classLabel: string;
}

export interface ClassTeacherAssignment {
  id: string;
  tenantId: string;
  teacherId: string;
  subjectId: string;
  subject: Subject;
  classLabel: string;
  section: string | null;
  createdAt: string;
}

export interface AssignTeacherInput {
  teacherId: string;
  subjectId: string;
  classLabel: string;
  section?: string;
}

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'LEAVE';

export type CapturedBy = 'biometric' | 'rfid' | 'qr' | 'manual' | 'facial';

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  studentId: string;
  subjectId: string;
  date: string;
  status: AttendanceStatus;
  capturedBy: CapturedBy;
  createdAt: string;
}

export interface MarkAttendanceInput {
  studentId: string;
  subjectId: string;
  date: string;
  status: AttendanceStatus;
  capturedBy: CapturedBy;
}

export interface MarkBulkAttendanceInput {
  subjectId: string;
  classLabel: string;
  date: string;
  capturedBy: CapturedBy;
  records: Array<{ studentId: string; status: AttendanceStatus }>;
}

export interface AttendanceSummary {
  tenantId: string;
  studentId: string;
  totalDays: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
  attendancePercentage: number;
}

export type FeeInvoiceStatus = 'PENDING' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE';

export type PaymentProvider = 'JAZZCASH' | 'EASYPAISA' | 'RAAST' | 'CASH';

export interface FeePayment {
  id: string;
  invoiceId: string;
  provider: PaymentProvider;
  providerRef: string | null;
  amount: string;
  paidAt: string;
}

export interface FeeInvoice {
  id: string;
  tenantId: string;
  studentId: string;
  amount: string;
  dueDate: string;
  status: FeeInvoiceStatus;
  createdAt: string;
  payments?: FeePayment[];
}

export interface FeeDefaulter extends FeeInvoice {
  daysOverdue: number;
}

export interface CreateFeeInvoiceInput {
  studentId: string;
  amount: number;
  dueDate: string;
}

export interface RecordPaymentInput {
  provider: PaymentProvider;
  providerRef?: string;
  amount: number;
}

export type ExamScheme = 'LOCAL_BOARD' | 'O_A_LEVEL';

export type OALevelGrade = 'A*' | 'A' | 'B' | 'C' | 'D' | 'E';

export interface Exam {
  id: string;
  tenantId: string;
  name: string;
  board: string;
  scheme: ExamScheme;
  totalMarks: number | null;
  createdAt: string;
}

export interface CreateExamInput {
  name: string;
  board: string;
  scheme: ExamScheme;
  totalMarks?: number;
}

export interface ExamResult {
  id: string;
  tenantId: string;
  examId: string;
  studentId: string;
  marks: number | null;
  letterGrade: OALevelGrade | null;
  equivalentPercentage: number | null;
  grade: string | null;
}

export interface ExamRankListEntry extends ExamResult {
  score: number;
}

export interface ExamResultWithExam extends ExamResult {
  exam: Exam;
}

export interface RecordResultInput {
  studentId: string;
  marks?: number;
  letterGrade?: OALevelGrade;
}

export type NotificationChannel = 'WHATSAPP' | 'SMS' | 'PUSH';

export type NotificationTemplate = 'FEE_REMINDER' | 'ATTENDANCE_ALERT' | 'CIRCULAR' | 'EXAM_RESULT' | 'GENERAL';

export type NotificationStatus = 'QUEUED' | 'SENT' | 'DELIVERED' | 'FAILED';

export interface Notification {
  id: string;
  tenantId: string;
  recipientPhone: string;
  channel: NotificationChannel;
  template: NotificationTemplate;
  payload: Record<string, string>;
  status: NotificationStatus;
  attempts: number;
  failureReason: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface SendNotificationInput {
  recipientPhone: string;
  channel: NotificationChannel;
  template: NotificationTemplate;
  payload: Record<string, string>;
}

export interface UpdateDeliveryStatusInput {
  status: 'DELIVERED' | 'FAILED';
  failureReason?: string;
}

// --- HR ---

export type StaffStatus = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';

export interface StaffMember {
  id: string;
  tenantId: string;
  firstName: string;
  lastName: string;
  designation: string;
  department: string;
  phone: string;
  email: string | null;
  joinDate: string;
  status: StaffStatus;
  createdAt: string;
}

export interface CreateStaffInput {
  firstName: string;
  lastName: string;
  designation: string;
  department: string;
  phone: string;
  email?: string;
  joinDate: string;
}

// --- Library ---

export interface Book {
  id: string;
  tenantId: string;
  title: string;
  author: string;
  isbn: string | null;
  totalCopies: number;
  availableCopies: number;
  createdAt: string;
}

export interface CreateBookInput {
  title: string;
  author: string;
  isbn?: string;
  totalCopies: number;
}

export interface BookCheckout {
  id: string;
  tenantId: string;
  bookId: string;
  book?: Book;
  studentId: string;
  checkoutDate: string;
  dueDate: string;
  returnedAt: string | null;
}

export interface CheckoutBookInput {
  bookId: string;
  studentId: string;
  dueDate: string;
}

// --- Transport ---

export interface Route {
  id: string;
  tenantId: string;
  name: string;
  stops: string[];
  createdAt: string;
  vehicles?: Vehicle[];
}

export interface CreateRouteInput {
  name: string;
  stops: string[];
}

export interface Vehicle {
  id: string;
  tenantId: string;
  plateNumber: string;
  capacity: number;
  driverName: string;
  routeId: string | null;
  route?: Route | null;
  createdAt: string;
}

export interface CreateVehicleInput {
  plateNumber: string;
  capacity: number;
  driverName: string;
  routeId?: string;
}

// --- Hostel ---

export interface Room {
  id: string;
  tenantId: string;
  building: string;
  roomNumber: string;
  capacity: number;
  occupied?: number;
  createdAt: string;
}

export interface CreateRoomInput {
  building: string;
  roomNumber: string;
  capacity: number;
}

export interface RoomAllocation {
  id: string;
  tenantId: string;
  roomId: string;
  room?: Room;
  studentId: string;
  allocatedAt: string;
  vacatedAt: string | null;
}

export interface AllocateRoomInput {
  roomId: string;
  studentId: string;
}

// --- Inventory ---

export interface InventoryItem {
  id: string;
  tenantId: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  createdAt: string;
}

export interface CreateItemInput {
  name: string;
  category: string;
  unit: string;
  quantity?: number;
}

export type StockMovementReason = 'PURCHASE' | 'ISSUE' | 'RETURN' | 'ADJUSTMENT' | 'DAMAGE';

export interface StockMovement {
  id: string;
  tenantId: string;
  itemId: string;
  delta: number;
  reason: StockMovementReason;
  notes: string | null;
  createdAt: string;
}

export interface RecordStockMovementInput {
  delta: number;
  reason: StockMovementReason;
  notes?: string;
}

// --- Compliance ---

export type ComplianceFilingStatus = 'PENDING' | 'FILED' | 'OVERDUE';

export interface ComplianceFiling {
  id: string;
  tenantId: string;
  title: string;
  province: string;
  dueDate: string;
  status: ComplianceFilingStatus;
  notes: string | null;
  createdAt: string;
}

export interface CreateFilingInput {
  title: string;
  province: string;
  dueDate: string;
  notes?: string;
}

export interface UpdateFilingStatusInput {
  status: ComplianceFilingStatus;
}

import { Badge } from '@/components/ui/badge';
import type {
  AdmissionStatus,
  AttendanceStatus,
  ComplianceFilingStatus,
  FeeInvoiceStatus,
  NotificationStatus,
  StaffStatus,
  StudentStatus,
} from '@/lib/types';

type Status =
  | AdmissionStatus
  | StudentStatus
  | AttendanceStatus
  | FeeInvoiceStatus
  | NotificationStatus
  | StaffStatus
  | ComplianceFilingStatus;

const VARIANTS: Record<Status, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  APPLIED: 'secondary',
  WAITLISTED: 'outline',
  OFFERED: 'default',
  ENROLLED: 'default',
  REJECTED: 'destructive',
  ACTIVE: 'default',
  GRADUATED: 'secondary',
  TRANSFERRED_OUT: 'outline',
  PRESENT: 'default',
  ABSENT: 'destructive',
  LATE: 'secondary',
  LEAVE: 'outline',
  PENDING: 'outline',
  PARTIALLY_PAID: 'secondary',
  PAID: 'default',
  OVERDUE: 'destructive',
  QUEUED: 'outline',
  SENT: 'secondary',
  DELIVERED: 'default',
  FAILED: 'destructive',
  ON_LEAVE: 'secondary',
  TERMINATED: 'destructive',
  FILED: 'default',
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={VARIANTS[status]}>{status.replace('_', ' ')}</Badge>;
}

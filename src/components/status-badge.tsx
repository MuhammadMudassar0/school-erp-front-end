import { Badge } from '@/components/ui/badge';
import type { AdmissionStatus, AttendanceStatus, StudentStatus } from '@/lib/types';

type Status = AdmissionStatus | StudentStatus | AttendanceStatus;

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
};

export function StatusBadge({ status }: { status: Status }) {
  return <Badge variant={VARIANTS[status]}>{status.replace('_', ' ')}</Badge>;
}

'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EmptyState } from '@/components/empty-state';
import { LabeledField } from '@/components/labeled-field';
import { StatusBadge } from '@/components/status-badge';
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, attendanceApi, studentsApi } from '@/lib/api';
import type { AttendanceStatus, AttendanceSummary, CapturedBy } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const ATTENDANCE_STATUSES: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'];
const CAPTURE_METHODS: CapturedBy[] = ['manual', 'biometric', 'rfid', 'qr', 'facial'];
const STATUS_FILTERS: Array<'ALL' | AttendanceStatus> = ['ALL', ...ATTENDANCE_STATUSES];

export default function AttendancePage() {
  const { tenantId } = useTenantId();

  // Bulk marking
  const [markDate, setMarkDate] = useState('');
  useEffect(() => {
    // new Date() must not run during prerender (Next.js Cache Components
    // flags it as non-deterministic) — this is the "defer" fix Next.js's own
    // error message recommends, so the setState-in-effect warning is expected here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMarkDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [markClassFilter, setMarkClassFilter] = useState('');
  const [capturedBy, setCapturedBy] = useState<CapturedBy>('manual');
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [submitting, setSubmitting] = useState(false);

  const roster = useResourceList(
    () => studentsApi.list(tenantId, markClassFilter || undefined, 'ACTIVE'),
    [tenantId, markClassFilter],
  );

  // Attendance log
  const [logStudentId, setLogStudentId] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [logFrom, setLogFrom] = useState('');
  const [logTo, setLogTo] = useState('');

  const log = useResourceList(
    () =>
      attendanceApi.list(tenantId, {
        studentId: logStudentId || undefined,
        status: logStatusFilter === 'ALL' ? undefined : logStatusFilter,
        from: logFrom || undefined,
        to: logTo || undefined,
      }),
    [tenantId, logStudentId, logStatusFilter, logFrom, logTo],
  );

  // Summary lookup — deliberately a manual, button-triggered fetch rather than
  // useResourceList: this is a one-off lookup, not data kept in sync with filters.
  const [summaryStudentId, setSummaryStudentId] = useState('');
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  async function handleSubmitBulk() {
    const records = roster.data.map((student) => ({
      studentId: student.id,
      status: statuses[student.id] ?? 'PRESENT',
    }));
    if (records.length === 0) {
      toast.error('No active students to mark');
      return;
    }
    setSubmitting(true);
    try {
      await attendanceApi.markBulk({ tenantId, date: markDate, capturedBy, records });
      toast.success(`Marked attendance for ${records.length} student(s)`);
      log.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to mark attendance');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookupSummary() {
    if (!summaryStudentId) return;
    setSummaryLoading(true);
    setSummary(null);
    try {
      setSummary(await attendanceApi.summary(tenantId, summaryStudentId));
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load summary');
    } finally {
      setSummaryLoading(false);
    }
  }

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view attendance." />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Attendance</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Mark attendance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <LabeledField label="Date" type="date" value={markDate} onChange={setMarkDate} />
            <Input
              placeholder="Filter by class"
              value={markClassFilter}
              onChange={(e) => setMarkClassFilter(e.target.value)}
              className="h-9 w-40"
            />
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Captured by</span>
              <Select value={capturedBy} onValueChange={(v) => setCapturedBy(v as CapturedBy)}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CAPTURE_METHODS.map((method) => (
                    <SelectItem key={method} value={method}>
                      {method}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleSubmitBulk} disabled={submitting || roster.data.length === 0}>
              {submitting ? 'Marking...' : 'Submit attendance'}
            </Button>
          </div>

          {roster.loading && <EmptyState message="Loading students..." />}
          {roster.error && <EmptyState message={roster.error} />}
          {!roster.loading && !roster.error && roster.data.length === 0 && (
            <EmptyState message="No active students found for this filter." />
          )}

          {!roster.loading && !roster.error && roster.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roster.data.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      {student.firstName} {student.lastName}
                    </TableCell>
                    <TableCell>
                      {student.classLabel}
                      {student.section ? ` - ${student.section}` : ''}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={statuses[student.id] ?? 'PRESENT'}
                        onValueChange={(v) =>
                          setStatuses((prev) => ({ ...prev, [student.id]: v as AttendanceStatus }))
                        }
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ATTENDANCE_STATUSES.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Attendance log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Input
              placeholder="Student ID"
              value={logStudentId}
              onChange={(e) => setLogStudentId(e.target.value)}
              className="h-9 w-48"
            />
            <LabeledField label="From" type="date" value={logFrom} onChange={setLogFrom} />
            <LabeledField label="To" type="date" value={logTo} onChange={setLogTo} />
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Status</span>
              <Select
                value={logStatusFilter}
                onValueChange={(v) => setLogStatusFilter(v as 'ALL' | AttendanceStatus)}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_FILTERS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {log.loading && <EmptyState message="Loading..." />}
          {log.error && <EmptyState message={log.error} />}
          {!log.loading && !log.error && log.data.length === 0 && (
            <EmptyState message="No attendance records yet." />
          )}

          {!log.loading && !log.error && log.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Captured by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.data.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.date.slice(0, 10)}</TableCell>
                    <TableCell className="font-mono text-xs">{record.studentId}</TableCell>
                    <TableCell>
                      <StatusBadge status={record.status} />
                    </TableCell>
                    <TableCell>{record.capturedBy}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Student summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-end gap-3">
            <Input
              placeholder="Student ID"
              value={summaryStudentId}
              onChange={(e) => setSummaryStudentId(e.target.value)}
              className="h-9 w-48"
            />
            <Button onClick={handleLookupSummary} disabled={!summaryStudentId || summaryLoading}>
              {summaryLoading ? 'Loading...' : 'Look up'}
            </Button>
          </div>

          {summary && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <SummaryStat label="Total days" value={summary.totalDays} />
              <SummaryStat label="Present" value={summary.present} />
              <SummaryStat label="Absent" value={summary.absent} />
              <SummaryStat label="Late" value={summary.late} />
              <SummaryStat label="Leave" value={summary.leave} />
              <SummaryStat
                label="Attendance %"
                value={`${summary.attendancePercentage}%`}
                className="col-span-2 sm:col-span-5"
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function SummaryStat({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className={`rounded-md border p-3 ${className ?? ''}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold">{value}</div>
    </div>
  );
}

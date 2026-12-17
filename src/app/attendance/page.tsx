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
import { StudentPicker } from '@/components/student-picker';
import { SubjectPicker } from '@/components/subject-picker';
import { useResourceList } from '@/hooks/use-resource-list';
import { useAuth } from '@/lib/auth-context';
import { ApiError, attendanceApi, studentsApi } from '@/lib/api';
import { isStaff } from '@/lib/roles';
import type { AttendanceStatus, AttendanceSummary, CapturedBy } from '@/lib/types';

const ATTENDANCE_STATUSES: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'LATE', 'LEAVE'];
const CAPTURE_METHODS: CapturedBy[] = ['manual', 'biometric', 'rfid', 'qr', 'facial'];
const STATUS_FILTERS: Array<'ALL' | AttendanceStatus> = ['ALL', ...ATTENDANCE_STATUSES];

export default function AttendancePage() {
  const { user } = useAuth();
  const canMark = !!user && isStaff(user.role);

  // Bulk marking (staff only)
  const [markDate, setMarkDate] = useState('');
  useEffect(() => {
    // new Date() must not run during prerender (Next.js Cache Components
    // flags it as non-deterministic) — this is the "defer" fix Next.js's own
    // error message recommends, so the setState-in-effect warning is expected here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMarkDate(new Date().toISOString().slice(0, 10));
  }, []);
  const [markClassFilter, setMarkClassFilter] = useState('');
  const [markSubjectId, setMarkSubjectId] = useState('');
  const [capturedBy, setCapturedBy] = useState<CapturedBy>('manual');
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [submitting, setSubmitting] = useState(false);

  const roster = useResourceList(
    () => studentsApi.list(markClassFilter || undefined, 'ACTIVE'),
    [markClassFilter],
  );

  // Attendance log
  const [logStudentId, setLogStudentId] = useState('');
  const [logSubjectId, setLogSubjectId] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState<'ALL' | AttendanceStatus>('ALL');
  const [logFrom, setLogFrom] = useState('');
  const [logTo, setLogTo] = useState('');

  const log = useResourceList(
    () =>
      attendanceApi.list({
        studentId: logStudentId || undefined,
        subjectId: logSubjectId === 'ALL' || !logSubjectId ? undefined : logSubjectId,
        status: logStatusFilter === 'ALL' ? undefined : logStatusFilter,
        from: logFrom || undefined,
        to: logTo || undefined,
      }),
    [logStudentId, logSubjectId, logStatusFilter, logFrom, logTo],
  );

  // Summary lookup — deliberately a manual, button-triggered fetch rather than
  // useResourceList: this is a one-off lookup, not data kept in sync with filters.
  const [summaryStudentId, setSummaryStudentId] = useState('');
  const [summarySubjectId, setSummarySubjectId] = useState('');
  const [summary, setSummary] = useState<AttendanceSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  async function handleSubmitBulk() {
    if (!markSubjectId) {
      toast.error('Pick a subject first');
      return;
    }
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
      await attendanceApi.markBulk({
        subjectId: markSubjectId,
        classLabel: markClassFilter,
        date: markDate,
        capturedBy,
        records,
      });
      toast.success(`Marked attendance for ${records.length} student(s)`);
      log.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to mark attendance');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLookupSummary() {
    // A STUDENT caller may omit studentId entirely — the API resolves it to
    // their own linked record.
    if (!summaryStudentId && user?.role !== 'STUDENT') return;
    setSummaryLoading(true);
    setSummary(null);
    try {
      setSummary(
        await attendanceApi.summary(summaryStudentId || undefined, summarySubjectId === 'ALL' ? undefined : summarySubjectId || undefined),
      );
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load summary');
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold">Attendance</h1>
      </div>

      {canMark && (
        <Card>
          <CardHeader>
            <CardTitle>Mark attendance</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <LabeledField label="Date" type="date" value={markDate} onChange={setMarkDate} />
              <Input
                placeholder="Class (e.g. Grade 2)"
                value={markClassFilter}
                onChange={(e) => setMarkClassFilter(e.target.value)}
                className="h-9 w-40"
              />
              <div className="grid gap-1.5">
                <span className="text-sm text-muted-foreground">Subject</span>
                <SubjectPicker value={markSubjectId} onChange={setMarkSubjectId} classLabel={markClassFilter} />
              </div>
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
      )}

      <Card>
        <CardHeader>
          <CardTitle>Attendance log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Student</span>
              <StudentPicker value={logStudentId} onChange={setLogStudentId} allowAll />
            </div>
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Subject</span>
              <SubjectPicker value={logSubjectId} onChange={setLogSubjectId} allowAll />
            </div>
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
                  <TableHead>Subject ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Captured by</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {log.data.map((record) => (
                  <TableRow key={record.id}>
                    <TableCell>{record.date.slice(0, 10)}</TableCell>
                    <TableCell className="font-mono text-xs">{record.studentId}</TableCell>
                    <TableCell className="font-mono text-xs">{record.subjectId}</TableCell>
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
          <div className="flex flex-wrap items-end gap-3">
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Student</span>
              <StudentPicker value={summaryStudentId} onChange={setSummaryStudentId} />
            </div>
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Subject (optional)</span>
              <SubjectPicker value={summarySubjectId} onChange={setSummarySubjectId} allowAll />
            </div>
            <Button
              onClick={handleLookupSummary}
              disabled={(!summaryStudentId && user?.role !== 'STUDENT') || summaryLoading}
            >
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

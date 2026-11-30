'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import { ApiError, studentsApi } from '@/lib/api';
import type { Student, StudentStatus } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const STATUS_FILTERS: Array<'ALL' | StudentStatus> = ['ALL', 'ACTIVE', 'GRADUATED', 'TRANSFERRED_OUT'];

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  classLabel: '',
  section: '',
  guardianName: '',
  guardianPhone: '',
};

export default function StudentsPage() {
  const { tenantId } = useTenantId();
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StudentStatus>('ALL');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [promoting, setPromoting] = useState<Student | null>(null);
  const [promoteForm, setPromoteForm] = useState({ classLabel: '', section: '' });

  const { data, loading, error, refetch } = useResourceList(
    () =>
      studentsApi.list(
        tenantId,
        classFilter || undefined,
        statusFilter === 'ALL' ? undefined : statusFilter,
      ),
    [tenantId, classFilter, statusFilter],
  );

  async function handleCreate() {
    setSubmitting(true);
    try {
      await studentsApi.create({ ...form, section: form.section || undefined, tenantId });
      toast.success('Student created');
      setOpen(false);
      setForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create student');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePromote() {
    if (!promoting) return;
    try {
      await studentsApi.promote(promoting.id, {
        classLabel: promoteForm.classLabel,
        section: promoteForm.section || undefined,
      });
      toast.success('Student promoted');
      setPromoting(null);
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to promote student');
    }
  }

  async function handleGraduate(student: Student) {
    try {
      await studentsApi.graduate(student.id);
      toast.success('Student graduated');
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to graduate student');
    }
  }

  async function handleTransferOut(student: Student) {
    try {
      await studentsApi.transferOut(student.id);
      toast.success('Student marked as transferred out');
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to transfer out student');
    }
  }

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view students." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Students</h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Filter by class"
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="h-9 w-36"
          />
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'ALL' | StudentStatus)}>
            <SelectTrigger className="w-40">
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
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button>New Student</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Student</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="First name" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} />
                <LabeledField label="Last name" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} />
                <LabeledField
                  label="Date of birth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(v) => setForm({ ...form, dateOfBirth: v })}
                />
                <LabeledField label="Class" value={form.classLabel} onChange={(v) => setForm({ ...form, classLabel: v })} />
                <LabeledField label="Section" value={form.section} onChange={(v) => setForm({ ...form, section: v })} />
                <LabeledField
                  label="Guardian name"
                  value={form.guardianName}
                  onChange={(v) => setForm({ ...form, guardianName: v })}
                />
                <LabeledField
                  label="Guardian phone"
                  value={form.guardianPhone}
                  onChange={(v) => setForm({ ...form, guardianPhone: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={submitting}>
                  {submitting ? 'Creating...' : 'Create'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && <EmptyState message="Loading..." />}
      {error && <EmptyState message={error} />}
      {!loading && !error && data.length === 0 && <EmptyState message="No students yet." />}

      {!loading && !error && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((student) => (
              <TableRow key={student.id}>
                <TableCell>
                  {student.firstName} {student.lastName}
                </TableCell>
                <TableCell>
                  {student.classLabel}
                  {student.section ? ` - ${student.section}` : ''}
                </TableCell>
                <TableCell>
                  <StatusBadge status={student.status} />
                </TableCell>
                <TableCell>
                  {student.status === 'ACTIVE' ? (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setPromoting(student);
                          setPromoteForm({ classLabel: '', section: '' });
                        }}
                      >
                        Promote
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleGraduate(student)}>
                        Graduate
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleTransferOut(student)}>
                        Transfer out
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">No actions</span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!promoting} onOpenChange={(v) => !v && setPromoting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Promote {promoting ? `${promoting.firstName} ${promoting.lastName}` : ''}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <LabeledField
              label="New class"
              value={promoteForm.classLabel}
              onChange={(v) => setPromoteForm({ ...promoteForm, classLabel: v })}
            />
            <LabeledField
              label="New section"
              value={promoteForm.section}
              onChange={(v) => setPromoteForm({ ...promoteForm, section: v })}
            />
          </div>
          <DialogFooter>
            <Button onClick={handlePromote}>Promote</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

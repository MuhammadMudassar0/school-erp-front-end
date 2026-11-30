'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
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
import { admissionsApi, ApiError } from '@/lib/api';
import { ADMISSION_TRANSITIONS, type AdmissionStatus, type Quota } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const STATUS_FILTERS: Array<'ALL' | AdmissionStatus> = [
  'ALL',
  'APPLIED',
  'WAITLISTED',
  'OFFERED',
  'ENROLLED',
  'REJECTED',
];

const QUOTAS: Quota[] = ['GENERAL', 'EWS', 'DG'];

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  dateOfBirth: '',
  classAppliedFor: '',
  guardianName: '',
  guardianPhone: '',
  quota: 'GENERAL' as Quota,
};

export default function AdmissionsPage() {
  const { tenantId } = useTenantId();
  const [statusFilter, setStatusFilter] = useState<'ALL' | AdmissionStatus>('ALL');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, refetch } = useResourceList(
    () => admissionsApi.list(tenantId, statusFilter === 'ALL' ? undefined : statusFilter),
    [tenantId, statusFilter],
  );

  async function handleCreate() {
    setSubmitting(true);
    try {
      await admissionsApi.create({ tenantId, applicant: form });
      toast.success('Application submitted');
      setOpen(false);
      setForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: AdmissionStatus) {
    try {
      await admissionsApi.updateStatus(id, status);
      toast.success(`Status updated to ${status}`);
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  }

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view admissions." />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Admissions</h1>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'ALL' | AdmissionStatus)}>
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
            <DialogTrigger render={<Button>New Application</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Application</DialogTitle>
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
                <LabeledField
                  label="Class applied for"
                  value={form.classAppliedFor}
                  onChange={(v) => setForm({ ...form, classAppliedFor: v })}
                />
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
                <div className="grid gap-1.5">
                  <Label>Quota</Label>
                  <Select value={form.quota} onValueChange={(v) => setForm({ ...form, quota: v as Quota })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {QUOTAS.map((q) => (
                        <SelectItem key={q} value={q}>
                          {q}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && <EmptyState message="Loading..." />}
      {error && <EmptyState message={error} />}
      {!loading && !error && data.length === 0 && <EmptyState message="No admissions yet." />}

      {!loading && !error && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Applicant</TableHead>
              <TableHead>Class</TableHead>
              <TableHead>Quota</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Change status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((admission) => {
              const nextStatuses = ADMISSION_TRANSITIONS[admission.status];
              return (
                <TableRow key={admission.id}>
                  <TableCell>
                    {admission.applicant.firstName} {admission.applicant.lastName}
                  </TableCell>
                  <TableCell>{admission.applicant.classAppliedFor}</TableCell>
                  <TableCell>{admission.applicant.quota}</TableCell>
                  <TableCell>
                    <StatusBadge status={admission.status} />
                  </TableCell>
                  <TableCell>
                    {nextStatuses.length > 0 ? (
                      <Select onValueChange={(v) => handleStatusChange(admission.id, v as AdmissionStatus)}>
                        <SelectTrigger className="w-36">
                          <SelectValue placeholder="Move to..." />
                        </SelectTrigger>
                        <SelectContent>
                          {nextStatuses.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-xs text-muted-foreground">Final</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

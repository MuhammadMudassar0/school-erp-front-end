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
import { ApiError, complianceApi } from '@/lib/api';
import type { ComplianceFilingStatus } from '@/lib/types';

const STATUS_FILTERS: Array<'ALL' | ComplianceFilingStatus> = ['ALL', 'PENDING', 'FILED', 'OVERDUE'];

export default function CompliancePage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ComplianceFilingStatus>('ALL');
  const { data, loading, error, refetch } = useResourceList(
    () => complianceApi.list({ status: statusFilter === 'ALL' ? undefined : statusFilter }),
    [statusFilter],
  );

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ title: '', province: '', dueDate: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate() {
    setSubmitting(true);
    try {
      await complianceApi.create({ ...form, notes: form.notes || undefined });
      toast.success('Filing added');
      setOpen(false);
      setForm({ title: '', province: '', dueDate: '', notes: '' });
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add filing');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: ComplianceFilingStatus) {
    try {
      await complianceApi.updateStatus(id, { status });
      toast.success('Status updated');
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Compliance</h1>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'ALL' | ComplianceFilingStatus)}>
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
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button>New Filing</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Compliance Filing</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
                <LabeledField label="Province" value={form.province} onChange={(v) => setForm({ ...form, province: v })} />
                <LabeledField label="Due date" type="date" value={form.dueDate} onChange={(v) => setForm({ ...form, dueDate: v })} />
                <LabeledField label="Notes (optional)" value={form.notes} onChange={(v) => setForm({ ...form, notes: v })} />
              </div>
              <DialogFooter>
                <Button onClick={handleCreate} disabled={submitting}>
                  {submitting ? 'Adding...' : 'Add'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {loading && <EmptyState message="Loading..." />}
      {error && <EmptyState message={error} />}
      {!loading && !error && data.length === 0 && <EmptyState message="No compliance filings yet." />}

      {!loading && !error && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Province</TableHead>
              <TableHead>Due date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((filing) => (
              <TableRow key={filing.id}>
                <TableCell>{filing.title}</TableCell>
                <TableCell>{filing.province}</TableCell>
                <TableCell>{filing.dueDate.slice(0, 10)}</TableCell>
                <TableCell>
                  <StatusBadge status={filing.status} />
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    {filing.status !== 'FILED' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(filing.id, 'FILED')}>
                        Mark filed
                      </Button>
                    )}
                    {filing.status !== 'OVERDUE' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(filing.id, 'OVERDUE')}>
                        Mark overdue
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

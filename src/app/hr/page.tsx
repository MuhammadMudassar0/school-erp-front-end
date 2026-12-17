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
import { ApiError, hrApi } from '@/lib/api';
import type { StaffStatus } from '@/lib/types';

const STATUS_FILTERS: Array<'ALL' | StaffStatus> = ['ALL', 'ACTIVE', 'ON_LEAVE', 'TERMINATED'];

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  designation: '',
  department: '',
  phone: '',
  email: '',
  joinDate: '',
};

export default function HrPage() {
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StaffStatus>('ALL');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  const { data, loading, error, refetch } = useResourceList(
    () => hrApi.list({ department: departmentFilter || undefined, status: statusFilter === 'ALL' ? undefined : statusFilter }),
    [departmentFilter, statusFilter],
  );

  async function handleCreate() {
    setSubmitting(true);
    try {
      await hrApi.create({ ...form, email: form.email || undefined });
      toast.success('Staff member added');
      setOpen(false);
      setForm(EMPTY_FORM);
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add staff member');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(id: string, status: StaffStatus) {
    try {
      await hrApi.updateStatus(id, status);
      toast.success('Status updated');
      refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update status');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">HR / Staff</h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Filter by department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-9 w-44"
          />
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as 'ALL' | StaffStatus)}>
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
            <DialogTrigger render={<Button>New Staff Member</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Staff Member</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="First name" value={form.firstName} onChange={(v) => setForm({ ...form, firstName: v })} />
                <LabeledField label="Last name" value={form.lastName} onChange={(v) => setForm({ ...form, lastName: v })} />
                <LabeledField label="Designation" value={form.designation} onChange={(v) => setForm({ ...form, designation: v })} />
                <LabeledField label="Department" value={form.department} onChange={(v) => setForm({ ...form, department: v })} />
                <LabeledField label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
                <LabeledField label="Email (optional)" value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
                <LabeledField label="Join date" type="date" value={form.joinDate} onChange={(v) => setForm({ ...form, joinDate: v })} />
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
      {!loading && !error && data.length === 0 && <EmptyState message="No staff members yet." />}

      {!loading && !error && data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Designation</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((staff) => (
              <TableRow key={staff.id}>
                <TableCell>
                  {staff.firstName} {staff.lastName}
                </TableCell>
                <TableCell>{staff.designation}</TableCell>
                <TableCell>{staff.department}</TableCell>
                <TableCell>{staff.phone}</TableCell>
                <TableCell>
                  <StatusBadge status={staff.status} />
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    {staff.status !== 'ACTIVE' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(staff.id, 'ACTIVE')}>
                        Reactivate
                      </Button>
                    )}
                    {staff.status !== 'ON_LEAVE' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(staff.id, 'ON_LEAVE')}>
                        On leave
                      </Button>
                    )}
                    {staff.status !== 'TERMINATED' && (
                      <Button size="sm" variant="outline" onClick={() => handleStatusChange(staff.id, 'TERMINATED')}>
                        Terminate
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

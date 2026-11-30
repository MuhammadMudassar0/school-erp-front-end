'use client';

import { useMemo, useState } from 'react';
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
import { StudentPicker } from '@/components/student-picker';
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, feesApi, studentsApi } from '@/lib/api';
import type { FeeInvoice, FeeInvoiceStatus, PaymentProvider } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const STATUS_FILTERS: Array<'ALL' | FeeInvoiceStatus> = ['ALL', 'PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE'];
const PAYMENT_PROVIDERS: PaymentProvider[] = ['JAZZCASH', 'EASYPAISA', 'RAAST', 'CASH'];

const EMPTY_INVOICE_FORM = { studentId: '', amount: '', dueDate: '' };
const EMPTY_PAYMENT_FORM = { provider: 'CASH' as PaymentProvider, providerRef: '', amount: '' };

export default function FeesPage() {
  const { tenantId } = useTenantId();

  const [filterStudentId, setFilterStudentId] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | FeeInvoiceStatus>('ALL');

  const invoices = useResourceList(
    () =>
      feesApi.list(tenantId, {
        studentId: filterStudentId === 'ALL' ? undefined : filterStudentId,
        status: filterStatus === 'ALL' ? undefined : filterStatus,
      }),
    [tenantId, filterStudentId, filterStatus],
  );

  const defaulters = useResourceList(() => feesApi.listDefaulters(tenantId), [tenantId]);
  const sortedDefaulters = useMemo(
    () => [...defaulters.data].sort((a, b) => b.daysOverdue - a.daysOverdue),
    [defaulters.data],
  );

  // Looked up once per page so the invoice/defaulter tables can show a
  // student's name instead of a raw ID, without each row fetching its own.
  const students = useResourceList(() => studentsApi.list(tenantId), [tenantId]);
  const studentLabel = (studentId: string) => {
    const student = students.data.find((s) => s.id === studentId);
    return student ? `${student.firstName} ${student.lastName}` : studentId;
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState(EMPTY_INVOICE_FORM);
  const [creating, setCreating] = useState(false);

  async function handleCreateInvoice() {
    if (!invoiceForm.studentId || !invoiceForm.amount || !invoiceForm.dueDate) {
      toast.error('Student, amount, and due date are required');
      return;
    }
    setCreating(true);
    try {
      await feesApi.create({
        tenantId,
        studentId: invoiceForm.studentId,
        amount: Number(invoiceForm.amount),
        dueDate: invoiceForm.dueDate,
      });
      toast.success('Invoice created');
      setCreateOpen(false);
      setInvoiceForm(EMPTY_INVOICE_FORM);
      invoices.refetch();
      defaulters.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create invoice');
    } finally {
      setCreating(false);
    }
  }

  const [paymentInvoice, setPaymentInvoice] = useState<FeeInvoice | null>(null);
  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT_FORM);
  const [recordingPayment, setRecordingPayment] = useState(false);

  async function handleRecordPayment() {
    if (!paymentInvoice || !paymentForm.amount) {
      toast.error('Amount is required');
      return;
    }
    setRecordingPayment(true);
    try {
      await feesApi.recordPayment(paymentInvoice.id, {
        provider: paymentForm.provider,
        providerRef: paymentForm.providerRef || undefined,
        amount: Number(paymentForm.amount),
      });
      const updated = await feesApi.get(paymentInvoice.id);
      toast.success(`Payment recorded — invoice now ${updated.status}`);
      setPaymentInvoice(null);
      setPaymentForm(EMPTY_PAYMENT_FORM);
      invoices.refetch();
      defaulters.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to record payment');
    } finally {
      setRecordingPayment(false);
    }
  }

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view fees." />;
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Fees</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger render={<Button>New Invoice</Button>} />
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Invoice</DialogTitle>
            </DialogHeader>
            <div className="grid gap-3">
              <div className="grid gap-1.5">
                <Label>Student</Label>
                <StudentPicker
                  value={invoiceForm.studentId}
                  onChange={(studentId) => setInvoiceForm({ ...invoiceForm, studentId })}
                />
              </div>
              <LabeledField
                label="Amount"
                type="number"
                value={invoiceForm.amount}
                onChange={(v) => setInvoiceForm({ ...invoiceForm, amount: v })}
              />
              <LabeledField
                label="Due date"
                type="date"
                value={invoiceForm.dueDate}
                onChange={(v) => setInvoiceForm({ ...invoiceForm, dueDate: v })}
              />
            </div>
            <DialogFooter>
              <Button onClick={handleCreateInvoice} disabled={creating}>
                {creating ? 'Creating...' : 'Create'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <span className="text-sm text-muted-foreground">Student</span>
            <StudentPicker value={filterStudentId} onChange={setFilterStudentId} allowAll placeholder="All students" />
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm text-muted-foreground">Status</span>
            <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'ALL' | FeeInvoiceStatus)}>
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
          </div>
        </div>

        {invoices.loading && <EmptyState message="Loading..." />}
        {invoices.error && <EmptyState message={invoices.error} />}
        {!invoices.loading && !invoices.error && invoices.data.length === 0 && (
          <EmptyState message="No invoices yet." />
        )}

        {!invoices.loading && !invoices.error && invoices.data.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.data.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>{studentLabel(invoice.studentId)}</TableCell>
                  <TableCell>{invoice.amount}</TableCell>
                  <TableCell>{invoice.dueDate.slice(0, 10)}</TableCell>
                  <TableCell>
                    <StatusBadge status={invoice.status} />
                  </TableCell>
                  <TableCell>
                    {invoice.status === 'PAID' ? (
                      <span className="text-xs text-muted-foreground">Paid</span>
                    ) : (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setPaymentInvoice(invoice);
                          setPaymentForm(EMPTY_PAYMENT_FORM);
                        }}
                      >
                        Record Payment
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Defaulters</h2>
        <p className="text-sm text-muted-foreground">
          Unpaid invoices past their due date, worst overdue first.
        </p>

        {defaulters.loading && <EmptyState message="Loading..." />}
        {defaulters.error && <EmptyState message={defaulters.error} />}
        {!defaulters.loading && !defaulters.error && sortedDefaulters.length === 0 && (
          <EmptyState message="No defaulters — everyone's up to date." />
        )}

        {!defaulters.loading && !defaulters.error && sortedDefaulters.length > 0 && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Due date</TableHead>
                <TableHead>Days overdue</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedDefaulters.map((invoice) => (
                <TableRow key={invoice.id}>
                  <TableCell>{studentLabel(invoice.studentId)}</TableCell>
                  <TableCell>{invoice.amount}</TableCell>
                  <TableCell>{invoice.dueDate.slice(0, 10)}</TableCell>
                  <TableCell className="font-medium text-destructive">{invoice.daysOverdue}</TableCell>
                  <TableCell>
                    <StatusBadge status={invoice.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={paymentInvoice !== null} onOpenChange={(open) => !open && setPaymentInvoice(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>Provider</Label>
              <Select
                value={paymentForm.provider}
                onValueChange={(v) => setPaymentForm({ ...paymentForm, provider: v as PaymentProvider })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_PROVIDERS.map((p) => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <LabeledField
              label="Provider reference (optional)"
              value={paymentForm.providerRef}
              onChange={(v) => setPaymentForm({ ...paymentForm, providerRef: v })}
            />
            <LabeledField
              label="Amount"
              type="number"
              value={paymentForm.amount}
              onChange={(v) => setPaymentForm({ ...paymentForm, amount: v })}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleRecordPayment} disabled={recordingPayment}>
              {recordingPayment ? 'Recording...' : 'Record Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

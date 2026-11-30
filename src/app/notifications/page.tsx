'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { EmptyState } from '@/components/empty-state';
import { LabeledField } from '@/components/labeled-field';
import { StatusBadge } from '@/components/status-badge';
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, notificationsApi } from '@/lib/api';
import type { Notification, NotificationChannel, NotificationStatus, NotificationTemplate } from '@/lib/types';
import { useTenantId } from '@/lib/use-tenant-id';

const CHANNELS: NotificationChannel[] = ['WHATSAPP', 'SMS', 'PUSH'];
const TEMPLATES: NotificationTemplate[] = [
  'FEE_REMINDER',
  'ATTENDANCE_ALERT',
  'CIRCULAR',
  'EXAM_RESULT',
  'GENERAL',
];
const STATUS_FILTERS: Array<'ALL' | NotificationStatus> = ['ALL', 'QUEUED', 'SENT', 'DELIVERED', 'FAILED'];

const EMPTY_SEND_FORM = {
  recipientPhone: '',
  channel: 'WHATSAPP' as NotificationChannel,
  template: 'GENERAL' as NotificationTemplate,
  payloadText: '',
};

// payload is a Record<string,string> on the backend — parsed here from
// simple "key: value" lines rather than a dynamic add/remove row UI, which
// would need its own array state for what's a rarely-large, free-form map.
function parsePayload(text: string): Record<string, string> {
  const payload: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const separatorIndex = line.indexOf(':');
    if (separatorIndex === -1) continue;
    const key = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    if (key) payload[key] = value;
  }
  return payload;
}

export default function NotificationsPage() {
  const { tenantId } = useTenantId();

  const [filterPhone, setFilterPhone] = useState('');
  const [filterChannel, setFilterChannel] = useState<'ALL' | NotificationChannel>('ALL');
  const [filterStatus, setFilterStatus] = useState<'ALL' | NotificationStatus>('ALL');

  const notifications = useResourceList(
    () =>
      notificationsApi.list(tenantId, {
        recipientPhone: filterPhone || undefined,
        channel: filterChannel === 'ALL' ? undefined : filterChannel,
        status: filterStatus === 'ALL' ? undefined : filterStatus,
      }),
    [tenantId, filterPhone, filterChannel, filterStatus],
  );

  const [sendForm, setSendForm] = useState(EMPTY_SEND_FORM);
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!sendForm.recipientPhone) {
      toast.error('Recipient phone is required');
      return;
    }
    setSending(true);
    try {
      const result = await notificationsApi.send({
        tenantId,
        recipientPhone: sendForm.recipientPhone,
        channel: sendForm.channel,
        template: sendForm.template,
        payload: parsePayload(sendForm.payloadText),
      });
      toast.success(`Notification ${result.status === 'SENT' ? 'sent' : 'failed'}: ${result.status}`);
      setSendForm(EMPTY_SEND_FORM);
      notifications.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to send notification');
    } finally {
      setSending(false);
    }
  }

  const [actingOn, setActingOn] = useState<string | null>(null);

  async function handleRetry(notification: Notification) {
    setActingOn(notification.id);
    try {
      const result = await notificationsApi.retry(notification.id);
      toast.success(`Retried — now ${result.status}`);
      notifications.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Retry failed');
    } finally {
      setActingOn(null);
    }
  }

  async function handleDeliveryStatus(notification: Notification, status: 'DELIVERED' | 'FAILED') {
    setActingOn(notification.id);
    try {
      await notificationsApi.updateDeliveryStatus(notification.id, { status });
      toast.success(`Marked ${status}`);
      notifications.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to update delivery status');
    } finally {
      setActingOn(null);
    }
  }

  if (!tenantId) {
    return <EmptyState message="Set a Tenant ID above to view notifications." />;
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h1 className="text-xl font-semibold">Send Notification</h1>
        <div className="grid max-w-md gap-3">
          <LabeledField
            label="Recipient phone"
            value={sendForm.recipientPhone}
            onChange={(v) => setSendForm({ ...sendForm, recipientPhone: v })}
          />
          <div className="grid gap-1.5">
            <Label>Channel</Label>
            <Select
              value={sendForm.channel}
              onValueChange={(v) => setSendForm({ ...sendForm, channel: v as NotificationChannel })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CHANNELS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Template</Label>
            <Select
              value={sendForm.template}
              onValueChange={(v) => setSendForm({ ...sendForm, template: v as NotificationTemplate })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TEMPLATES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t.replace('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label>Payload (one &quot;key: value&quot; per line)</Label>
            <Textarea
              value={sendForm.payloadText}
              onChange={(e) => setSendForm({ ...sendForm, payloadText: e.target.value })}
              placeholder={'studentName: Hira Shah\namountDue: 5000'}
              rows={3}
            />
          </div>
          <Button onClick={handleSend} disabled={sending}>
            {sending ? 'Sending...' : 'Send'}
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <LabeledField label="Recipient phone" value={filterPhone} onChange={setFilterPhone} />
          <div className="grid gap-1.5">
            <span className="text-sm text-muted-foreground">Channel</span>
            <Select
              value={filterChannel}
              onValueChange={(v) => setFilterChannel(v as 'ALL' | NotificationChannel)}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">ALL</SelectItem>
                {CHANNELS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <span className="text-sm text-muted-foreground">Status</span>
            <Select value={filterStatus} onValueChange={(v) => setFilterStatus(v as 'ALL' | NotificationStatus)}>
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

        {notifications.loading && <EmptyState message="Loading..." />}
        {notifications.error && <EmptyState message={notifications.error} />}
        {!notifications.loading && !notifications.error && notifications.data.length === 0 && (
          <EmptyState message="No notifications yet." />
        )}

        {!notifications.loading && !notifications.error && notifications.data.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              &quot;Mark Delivered/Failed&quot; simulates the delivery webhook a real WhatsApp/SMS provider
              would call — a live integration would set this automatically, not via a manual button.
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Recipient</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Template</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Attempts</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {notifications.data.map((n) => (
                  <TableRow key={n.id}>
                    <TableCell>{n.recipientPhone}</TableCell>
                    <TableCell>{n.channel}</TableCell>
                    <TableCell>{n.template.replace('_', ' ')}</TableCell>
                    <TableCell>
                      <StatusBadge status={n.status} />
                      {n.status === 'FAILED' && n.failureReason && (
                        <p className="mt-1 text-xs text-muted-foreground">{n.failureReason}</p>
                      )}
                    </TableCell>
                    <TableCell>{n.attempts}</TableCell>
                    <TableCell className="space-x-2">
                      {n.status === 'FAILED' && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={actingOn === n.id}
                          onClick={() => handleRetry(n)}
                        >
                          Retry
                        </Button>
                      )}
                      {n.status === 'SENT' && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actingOn === n.id}
                            onClick={() => handleDeliveryStatus(n, 'DELIVERED')}
                          >
                            Mark Delivered
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={actingOn === n.id}
                            onClick={() => handleDeliveryStatus(n, 'FAILED')}
                          >
                            Mark Failed
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}

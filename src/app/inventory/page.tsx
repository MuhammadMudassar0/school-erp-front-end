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
import { useResourceList } from '@/hooks/use-resource-list';
import { ApiError, inventoryApi } from '@/lib/api';
import type { StockMovementReason } from '@/lib/types';

const REASONS: StockMovementReason[] = ['PURCHASE', 'ISSUE', 'RETURN', 'ADJUSTMENT', 'DAMAGE'];

export default function InventoryPage() {
  const [categoryFilter, setCategoryFilter] = useState('');
  const items = useResourceList(() => inventoryApi.list(categoryFilter || undefined), [categoryFilter]);

  const [itemOpen, setItemOpen] = useState(false);
  const [itemForm, setItemForm] = useState({ name: '', category: '', unit: '', quantity: '0' });
  const [submittingItem, setSubmittingItem] = useState(false);

  const [movementItemId, setMovementItemId] = useState<string | null>(null);
  const [movementForm, setMovementForm] = useState({ delta: '', reason: 'PURCHASE' as StockMovementReason, notes: '' });
  const [submittingMovement, setSubmittingMovement] = useState(false);

  async function handleCreateItem() {
    setSubmittingItem(true);
    try {
      await inventoryApi.create({
        name: itemForm.name,
        category: itemForm.category,
        unit: itemForm.unit,
        quantity: Number(itemForm.quantity) || 0,
      });
      toast.success('Item added');
      setItemOpen(false);
      setItemForm({ name: '', category: '', unit: '', quantity: '0' });
      items.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add item');
    } finally {
      setSubmittingItem(false);
    }
  }

  async function handleRecordMovement() {
    if (!movementItemId) return;
    setSubmittingMovement(true);
    try {
      await inventoryApi.recordMovement(movementItemId, {
        delta: Number(movementForm.delta),
        reason: movementForm.reason,
        notes: movementForm.notes || undefined,
      });
      toast.success('Stock movement recorded');
      setMovementItemId(null);
      setMovementForm({ delta: '', reason: 'PURCHASE', notes: '' });
      items.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to record movement');
    } finally {
      setSubmittingMovement(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Inventory</h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 w-40"
          />
          <Dialog open={itemOpen} onOpenChange={setItemOpen}>
            <DialogTrigger render={<Button>New Item</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Inventory Item</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Name" value={itemForm.name} onChange={(v) => setItemForm({ ...itemForm, name: v })} />
                <LabeledField label="Category" value={itemForm.category} onChange={(v) => setItemForm({ ...itemForm, category: v })} />
                <LabeledField label="Unit (e.g. box, piece)" value={itemForm.unit} onChange={(v) => setItemForm({ ...itemForm, unit: v })} />
                <LabeledField
                  label="Starting quantity"
                  type="number"
                  value={itemForm.quantity}
                  onChange={(v) => setItemForm({ ...itemForm, quantity: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreateItem} disabled={submittingItem}>
                  {submittingItem ? 'Adding...' : 'Add'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {items.loading && <EmptyState message="Loading..." />}
      {items.error && <EmptyState message={items.error} />}
      {!items.loading && !items.error && items.data.length === 0 && <EmptyState message="No inventory items yet." />}
      {!items.loading && !items.error && items.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Quantity</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.data.map((item) => (
              <TableRow key={item.id}>
                <TableCell>{item.name}</TableCell>
                <TableCell>{item.category}</TableCell>
                <TableCell>
                  {item.quantity} {item.unit}
                </TableCell>
                <TableCell>
                  <Button size="sm" variant="outline" onClick={() => setMovementItemId(item.id)}>
                    Record movement
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!movementItemId} onOpenChange={(v) => !v && setMovementItemId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record stock movement</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3">
            <LabeledField
              label="Delta (negative to remove stock)"
              type="number"
              value={movementForm.delta}
              onChange={(v) => setMovementForm({ ...movementForm, delta: v })}
            />
            <div className="grid gap-1.5">
              <span className="text-sm text-muted-foreground">Reason</span>
              <Select
                value={movementForm.reason}
                onValueChange={(v) => setMovementForm({ ...movementForm, reason: v as StockMovementReason })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {REASONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {r}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <LabeledField
              label="Notes (optional)"
              value={movementForm.notes}
              onChange={(v) => setMovementForm({ ...movementForm, notes: v })}
            />
          </div>
          <DialogFooter>
            <Button onClick={handleRecordMovement} disabled={submittingMovement}>
              {submittingMovement ? 'Recording...' : 'Record'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

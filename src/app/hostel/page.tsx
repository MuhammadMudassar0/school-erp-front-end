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
import { StudentPicker } from '@/components/student-picker';
import { useResourceList } from '@/hooks/use-resource-list';
import { useAuth } from '@/lib/auth-context';
import { ApiError, hostelApi } from '@/lib/api';
import { isAdmin } from '@/lib/roles';

export default function HostelPage() {
  const { user } = useAuth();
  const canManage = !!user && isAdmin(user.role);

  const rooms = useResourceList(() => hostelApi.listRooms(), []);
  const allocations = useResourceList(() => hostelApi.listAllocations(), []);

  const [roomOpen, setRoomOpen] = useState(false);
  const [roomForm, setRoomForm] = useState({ building: '', roomNumber: '', capacity: '' });
  const [submittingRoom, setSubmittingRoom] = useState(false);

  const [allocateOpen, setAllocateOpen] = useState(false);
  const [allocateForm, setAllocateForm] = useState({ roomId: '', studentId: '' });
  const [submittingAllocation, setSubmittingAllocation] = useState(false);

  async function handleCreateRoom() {
    setSubmittingRoom(true);
    try {
      await hostelApi.createRoom({
        building: roomForm.building,
        roomNumber: roomForm.roomNumber,
        capacity: Number(roomForm.capacity),
      });
      toast.success('Room added');
      setRoomOpen(false);
      setRoomForm({ building: '', roomNumber: '', capacity: '' });
      rooms.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add room');
    } finally {
      setSubmittingRoom(false);
    }
  }

  async function handleAllocate() {
    setSubmittingAllocation(true);
    try {
      await hostelApi.allocate(allocateForm);
      toast.success('Room allocated');
      setAllocateOpen(false);
      setAllocateForm({ roomId: '', studentId: '' });
      allocations.refetch();
      rooms.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to allocate room');
    } finally {
      setSubmittingAllocation(false);
    }
  }

  async function handleVacate(allocationId: string) {
    try {
      await hostelApi.vacate(allocationId);
      toast.success('Allocation vacated');
      allocations.refetch();
      rooms.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to vacate allocation');
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Hostel</h1>
        {canManage && (
          <Dialog open={roomOpen} onOpenChange={setRoomOpen}>
            <DialogTrigger render={<Button>New Room</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Room</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Building" value={roomForm.building} onChange={(v) => setRoomForm({ ...roomForm, building: v })} />
                <LabeledField
                  label="Room number"
                  value={roomForm.roomNumber}
                  onChange={(v) => setRoomForm({ ...roomForm, roomNumber: v })}
                />
                <LabeledField
                  label="Capacity"
                  type="number"
                  value={roomForm.capacity}
                  onChange={(v) => setRoomForm({ ...roomForm, capacity: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreateRoom} disabled={submittingRoom}>
                  {submittingRoom ? 'Adding...' : 'Add'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {rooms.loading && <EmptyState message="Loading..." />}
      {rooms.error && <EmptyState message={rooms.error} />}
      {!rooms.loading && !rooms.error && rooms.data.length === 0 && <EmptyState message="No rooms yet." />}
      {!rooms.loading && !rooms.error && rooms.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead>Room</TableHead>
              <TableHead>Occupancy</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rooms.data.map((room) => (
              <TableRow key={room.id}>
                <TableCell>{room.building}</TableCell>
                <TableCell>{room.roomNumber}</TableCell>
                <TableCell>
                  {room.occupied ?? 0} / {room.capacity}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Allocations</CardTitle>
          {canManage && (
            <Dialog open={allocateOpen} onOpenChange={setAllocateOpen}>
              <DialogTrigger render={<Button size="sm">Allocate room</Button>} />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Allocate a room</DialogTitle>
                </DialogHeader>
                <div className="grid gap-3">
                  <div className="grid gap-1.5">
                    <span className="text-sm text-muted-foreground">Room</span>
                    <Select
                      value={allocateForm.roomId}
                      onValueChange={(v) => setAllocateForm({ ...allocateForm, roomId: v as string })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select room..." />
                      </SelectTrigger>
                      <SelectContent>
                        {rooms.data.map((room) => (
                          <SelectItem key={room.id} value={room.id}>
                            {room.building} - {room.roomNumber} ({room.occupied ?? 0}/{room.capacity})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-1.5">
                    <span className="text-sm text-muted-foreground">Student</span>
                    <StudentPicker
                      value={allocateForm.studentId}
                      onChange={(v) => setAllocateForm({ ...allocateForm, studentId: v })}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleAllocate} disabled={submittingAllocation}>
                    {submittingAllocation ? 'Allocating...' : 'Allocate'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {allocations.loading && <EmptyState message="Loading..." />}
          {allocations.error && <EmptyState message={allocations.error} />}
          {!allocations.loading && !allocations.error && allocations.data.length === 0 && (
            <EmptyState message="No allocations yet." />
          )}
          {!allocations.loading && !allocations.error && allocations.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Room</TableHead>
                  <TableHead>Student ID</TableHead>
                  <TableHead>Allocated</TableHead>
                  <TableHead>Vacated</TableHead>
                  {canManage && <TableHead>Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {allocations.data.map((allocation) => (
                  <TableRow key={allocation.id}>
                    <TableCell>
                      {allocation.room ? `${allocation.room.building} - ${allocation.room.roomNumber}` : allocation.roomId}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{allocation.studentId}</TableCell>
                    <TableCell>{allocation.allocatedAt.slice(0, 10)}</TableCell>
                    <TableCell>{allocation.vacatedAt ? allocation.vacatedAt.slice(0, 10) : '—'}</TableCell>
                    {canManage && (
                      <TableCell>
                        {!allocation.vacatedAt && (
                          <Button size="sm" variant="outline" onClick={() => handleVacate(allocation.id)}>
                            Vacate
                          </Button>
                        )}
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

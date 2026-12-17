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
import { useResourceList } from '@/hooks/use-resource-list';
import { useAuth } from '@/lib/auth-context';
import { ApiError, transportApi } from '@/lib/api';
import { isAdmin } from '@/lib/roles';

export default function TransportPage() {
  const { user } = useAuth();
  const canManage = !!user && isAdmin(user.role);

  const routes = useResourceList(() => transportApi.listRoutes(), []);
  const vehicles = useResourceList(() => transportApi.listVehicles(), []);

  const [routeOpen, setRouteOpen] = useState(false);
  const [routeForm, setRouteForm] = useState({ name: '', stops: '' });
  const [submittingRoute, setSubmittingRoute] = useState(false);

  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [vehicleForm, setVehicleForm] = useState({ plateNumber: '', capacity: '', driverName: '', routeId: '' });
  const [submittingVehicle, setSubmittingVehicle] = useState(false);

  async function handleCreateRoute() {
    setSubmittingRoute(true);
    try {
      await transportApi.createRoute({
        name: routeForm.name,
        stops: routeForm.stops.split(',').map((s) => s.trim()).filter(Boolean),
      });
      toast.success('Route created');
      setRouteOpen(false);
      setRouteForm({ name: '', stops: '' });
      routes.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to create route');
    } finally {
      setSubmittingRoute(false);
    }
  }

  async function handleCreateVehicle() {
    setSubmittingVehicle(true);
    try {
      await transportApi.createVehicle({
        plateNumber: vehicleForm.plateNumber,
        capacity: Number(vehicleForm.capacity),
        driverName: vehicleForm.driverName,
        routeId: vehicleForm.routeId || undefined,
      });
      toast.success('Vehicle added');
      setVehicleOpen(false);
      setVehicleForm({ plateNumber: '', capacity: '', driverName: '', routeId: '' });
      vehicles.refetch();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to add vehicle');
    } finally {
      setSubmittingVehicle(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-xl font-semibold">Transport</h1>
        {canManage && (
          <Dialog open={routeOpen} onOpenChange={setRouteOpen}>
            <DialogTrigger render={<Button>New Route</Button>} />
            <DialogContent>
              <DialogHeader>
                <DialogTitle>New Route</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3">
                <LabeledField label="Name" value={routeForm.name} onChange={(v) => setRouteForm({ ...routeForm, name: v })} />
                <LabeledField
                  label="Stops (comma-separated)"
                  value={routeForm.stops}
                  onChange={(v) => setRouteForm({ ...routeForm, stops: v })}
                />
              </div>
              <DialogFooter>
                <Button onClick={handleCreateRoute} disabled={submittingRoute}>
                  {submittingRoute ? 'Creating...' : 'Create'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {routes.loading && <EmptyState message="Loading..." />}
      {routes.error && <EmptyState message={routes.error} />}
      {!routes.loading && !routes.error && routes.data.length === 0 && <EmptyState message="No routes yet." />}
      {!routes.loading && !routes.error && routes.data.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Stops</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {routes.data.map((route) => (
              <TableRow key={route.id}>
                <TableCell>{route.name}</TableCell>
                <TableCell>{route.stops.join(' → ')}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Vehicles</CardTitle>
          {canManage && (
            <Dialog open={vehicleOpen} onOpenChange={setVehicleOpen}>
              <DialogTrigger render={<Button size="sm">New Vehicle</Button>} />
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>New Vehicle</DialogTitle>
                </DialogHeader>
                <div className="grid gap-3">
                  <LabeledField
                    label="Plate number"
                    value={vehicleForm.plateNumber}
                    onChange={(v) => setVehicleForm({ ...vehicleForm, plateNumber: v })}
                  />
                  <LabeledField
                    label="Capacity"
                    type="number"
                    value={vehicleForm.capacity}
                    onChange={(v) => setVehicleForm({ ...vehicleForm, capacity: v })}
                  />
                  <LabeledField
                    label="Driver name"
                    value={vehicleForm.driverName}
                    onChange={(v) => setVehicleForm({ ...vehicleForm, driverName: v })}
                  />
                  <div className="grid gap-1.5">
                    <span className="text-sm text-muted-foreground">Route (optional)</span>
                    <Select
                      value={vehicleForm.routeId}
                      onValueChange={(v) => setVehicleForm({ ...vehicleForm, routeId: v as string })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select route..." />
                      </SelectTrigger>
                      <SelectContent>
                        {routes.data.map((route) => (
                          <SelectItem key={route.id} value={route.id}>
                            {route.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={handleCreateVehicle} disabled={submittingVehicle}>
                    {submittingVehicle ? 'Adding...' : 'Add'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}
        </CardHeader>
        <CardContent>
          {vehicles.loading && <EmptyState message="Loading..." />}
          {vehicles.error && <EmptyState message={vehicles.error} />}
          {!vehicles.loading && !vehicles.error && vehicles.data.length === 0 && (
            <EmptyState message="No vehicles yet." />
          )}
          {!vehicles.loading && !vehicles.error && vehicles.data.length > 0 && (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plate</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Route</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.data.map((vehicle) => (
                  <TableRow key={vehicle.id}>
                    <TableCell>{vehicle.plateNumber}</TableCell>
                    <TableCell>{vehicle.capacity}</TableCell>
                    <TableCell>{vehicle.driverName}</TableCell>
                    <TableCell>{vehicle.route?.name ?? '—'}</TableCell>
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

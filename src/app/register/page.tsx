'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LabeledField } from '@/components/labeled-field';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';
import type { UserRole } from '@/lib/types';

const ROLES: UserRole[] = [
  'SUPER_ADMIN',
  'TRUST_ADMIN',
  'CAMPUS_ADMIN',
  'PRINCIPAL',
  'TEACHER',
  'ACCOUNTANT',
  'PARENT',
  'STUDENT',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const [tenantId, setTenantId] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('CAMPUS_ADMIN');
  const [studentId, setStudentId] = useState('');
  const [childStudentIds, setChildStudentIds] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await register({
        tenantId,
        email,
        password,
        role,
        phone: phone || undefined,
        studentId: role === 'STUDENT' && studentId ? studentId : undefined,
        childStudentIds:
          role === 'PARENT' && childStudentIds
            ? childStudentIds.split(',').map((id) => id.trim()).filter(Boolean)
            : undefined,
      });
      toast.success('Account created');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to register');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Register</CardTitle>
          <CardDescription>
            Create the first account for a school/campus. The tenant must already exist.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-1.5">
            <Label>Tenant ID</Label>
            <Input value={tenantId} onChange={(e) => setTenantId(e.target.value)} placeholder="the existing tenant's id" />
            <p className="text-xs text-muted-foreground">
              The campus/school this account belongs to — it must already exist.
            </p>
          </div>
          <LabeledField label="Email" type="email" value={email} onChange={setEmail} />
          <LabeledField label="Password" type="password" value={password} onChange={setPassword} />
          <LabeledField label="Phone (optional)" value={phone} onChange={setPhone} />
          <div className="grid gap-1.5">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r} value={r}>
                    {r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {role === 'STUDENT' && (
            <div className="grid gap-1.5">
              <Label>Student ID (optional)</Label>
              <Input
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="existing Student record id to link"
              />
              <p className="text-xs text-muted-foreground">
                Links this login to an existing student record so it only ever sees that student&apos;s own data.
              </p>
            </div>
          )}
          {role === 'PARENT' && (
            <div className="grid gap-1.5">
              <Label>Child student ID(s) (optional)</Label>
              <Input
                value={childStudentIds}
                onChange={(e) => setChildStudentIds(e.target.value)}
                placeholder="comma-separated Student record ids"
              />
              <p className="text-xs text-muted-foreground">
                Links this login to one or more children so it only ever sees their data.
              </p>
            </div>
          )}
          <Button onClick={handleSubmit} disabled={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-foreground underline">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LabeledField } from '@/components/labeled-field';
import { useAuth } from '@/lib/auth-context';
import { ApiError } from '@/lib/api';

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    try {
      await login({ email, password });
      toast.success('Signed in');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm">
      <Card>
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>School ERP</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <LabeledField label="Email" type="email" value={email} onChange={setEmail} />
          <LabeledField label="Password" type="password" value={password} onChange={setPassword} />
          <Button onClick={handleSubmit} disabled={submitting} className="w-full">
            {submitting ? 'Signing in...' : 'Sign in'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            No account?{' '}
            <Link href="/register" className="font-medium text-foreground underline">
              Register a tenant admin
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

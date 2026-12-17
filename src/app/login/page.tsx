'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { LabeledField } from '@/components/labeled-field';
import { AuthShell } from '@/components/auth-shell';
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
    <AuthShell heading="Sign in" subheading="Enter your email and password to continue.">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit();
        }}
      >
        <LabeledField label="Email" type="email" value={email} onChange={setEmail} />
        <LabeledField label="Password" type="password" value={password} onChange={setPassword} />
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? 'Signing in…' : 'Sign in'}
        </Button>
        <p className="text-sm text-muted-foreground">
          No account?{' '}
          <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
            Register a tenant admin
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

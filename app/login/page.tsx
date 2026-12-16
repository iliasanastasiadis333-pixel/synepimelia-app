'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import { LegalNote } from '@/components/LegalNote';
import { OAuthButtons } from '@/components/OAuthButtons';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';
import { isNativeApp, signInWithGoogleNative } from '@/lib/nativeAuth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Clear localStorage demo data if exists
      localStorage.removeItem('demo_mode');
      localStorage.removeItem('demo_user_id');
      localStorage.removeItem('demo_case_id');

      router.push('/dashboard');
    } catch (err) {
      setError(greekError(err, 'Η σύνδεση απέτυχε. Δοκιμάστε ξανά.'));
    } finally {
      setIsLoading(false);
    }
  };

  const openDemo = () => {
    localStorage.setItem('demo_mode', 'true');
    router.push('/dashboard');
  };

  const handleGoogle = async () => {
    setIsOAuthLoading(true);
    setError('');
    localStorage.removeItem('demo_mode');

    try {
      if (isNativeApp()) {
        const nativeError = await signInWithGoogleNative();
        if (nativeError) throw new Error(nativeError);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(greekError(err, 'Η σύνδεση απέτυχε. Δοκιμάστε ξανά.'));
      setIsOAuthLoading(false);
    }
  };

  return (
    <AuthShell title="Καλώς ήρθατε ξανά">
      <form onSubmit={handleEmailLogin} className="space-y-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading || isOAuthLoading}
          required
        />
        <TextField
          label="Κωδικός πρόσβασης"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isLoading || isOAuthLoading}
          required
        />
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="font-semibold text-ink underline underline-offset-4">
            Ξεχάσατε τον κωδικό;
          </Link>
        </p>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" block disabled={isLoading || isOAuthLoading || !email || !password}>
          {isLoading ? 'Σύνδεση...' : 'Σύνδεση'}
        </Button>
      </form>

      <OAuthButtons busy={isOAuthLoading} busyLabel="Σύνδεση..." disabled={isLoading || isOAuthLoading} onSelect={handleGoogle} />

      <LegalNote />

      <p className="text-center text-sm text-muted">
        Δεν έχετε λογαριασμό;{' '}
        <Link href="/signup" className="font-semibold text-ink underline underline-offset-4">
          Εγγραφή
        </Link>
      </p>

      {/* Μόνο στην τοπική ανάπτυξη, για δοκιμές χωρίς λογαριασμό. */}
      {process.env.NODE_ENV !== 'production' && (
        <Button variant="text" block onClick={openDemo}>
          Άνοιγμα του demo
        </Button>
      )}
    </AuthShell>
  );
}

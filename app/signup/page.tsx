'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import { OAuthButtons } from '@/components/OAuthButtons';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';
import { isNativeApp, signInWithGoogleNative } from '@/lib/nativeAuth';

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isOAuthLoading, setIsOAuthLoading] = useState<'google' | 'apple' | null>(null);

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (password !== confirmPassword) {
      setError('Οι κωδικοί δεν ταιριάζουν');
      return;
    }

    if (password.length < 6) {
      setError('Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες');
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

      setSuccess('Ελέγξτε το email σας για επιβεβαίωση!');
      setEmail('');
      setPassword('');
      setConfirmPassword('');

      // Redirect after 2 seconds
      setTimeout(() => {
        router.push('/login');
      }, 2000);
    } catch (err) {
      setError(greekError(err, 'Η εγγραφή απέτυχε. Δοκιμάστε ξανά.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    setIsOAuthLoading(provider);
    setError('');
    localStorage.removeItem('demo_mode');

    try {
      if (isNativeApp() && provider === 'google') {
        const nativeError = await signInWithGoogleNative();
        if (nativeError) throw new Error(nativeError);
        return;
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;
    } catch (err) {
      setError(greekError(err, 'Η εγγραφή απέτυχε. Δοκιμάστε ξανά.'));
      setIsOAuthLoading(null);
    }
  };

  return (
    <AuthShell title="Νέος λογαριασμός">
      <form onSubmit={handleEmailSignup} className="space-y-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading || isOAuthLoading !== null}
          required
        />
        <TextField
          label="Κωδικός πρόσβασης"
          type="password"
          autoComplete="new-password"
          hint="Τουλάχιστον 6 χαρακτήρες"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          disabled={isLoading || isOAuthLoading !== null}
          required
        />
        <TextField
          label="Επιβεβαίωση κωδικού"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={isLoading || isOAuthLoading !== null}
          required
        />
        {error && <Notice tone="error">{error}</Notice>}
        {success && <Notice tone="success">{success}</Notice>}
        <Button type="submit" block disabled={isLoading || isOAuthLoading !== null || !email || !password || !confirmPassword}>
          {isLoading ? 'Δημιουργία...' : 'Εγγραφή'}
        </Button>
      </form>

      <OAuthButtons busy={isOAuthLoading} busyLabel="Εγγραφή..." disabled={isLoading || isOAuthLoading !== null} onSelect={handleOAuth} />

      <p className="text-center text-sm text-muted">
        Έχετε ήδη λογαριασμό;{' '}
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          Σύνδεση
        </Link>
      </p>
    </AuthShell>
  );
}

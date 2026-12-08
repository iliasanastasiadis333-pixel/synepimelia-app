'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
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
      setError(err instanceof Error ? err.message : 'Signup failed');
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
      setError(err instanceof Error ? err.message : `${provider} signup failed`);
      setIsOAuthLoading(null);
    }
  };

  return (
    <AuthShell title="Νέος λογαριασμός">
      {/* Email Signup Form */}
      <form onSubmit={handleEmailSignup} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700 mb-2">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            disabled={isLoading || isOAuthLoading !== null}
            className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent disabled:bg-stone-100"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-2">
            Κωδικός Πρόσβασης
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Τουλάχιστον 6 χαρακτήρες"
            disabled={isLoading || isOAuthLoading !== null}
            className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent disabled:bg-stone-100"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-stone-700 mb-2">
            Επιβεβαίωση Κωδικού
          </label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Επαναλάβετε τον κωδικό"
            disabled={isLoading || isOAuthLoading !== null}
            className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent disabled:bg-stone-100"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || isOAuthLoading !== null || !email || !password || !confirmPassword}
          className="w-full px-4 py-3 bg-brand-700 text-white font-semibold rounded-full hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
        >
          {isLoading ? 'Δημιουργία...' : 'Εγγραφή'}
        </button>
      </form>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm">
          {success}
        </div>
      )}

      {/* Divider */}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-stone-300"></div>
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-3 bg-paper text-stone-500">ή</span>
        </div>
      </div>

      {/* OAuth Buttons */}
      <div className="space-y-3">
        <button
          onClick={() => handleOAuth('google')}
          disabled={isLoading || isOAuthLoading !== null}
          className="w-full px-4 py-3 bg-white border border-stone-300 text-ink font-medium rounded-full hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
            <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
            <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
            <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
          </svg>
          {isOAuthLoading === 'google' ? 'Εγγραφή...' : 'Συνέχεια με Google'}
        </button>

        <button
          onClick={() => handleOAuth('apple')}
          disabled={isLoading || isOAuthLoading !== null}
          className="w-full px-4 py-3 bg-white border border-stone-300 text-ink font-medium rounded-full hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
        >
          {isOAuthLoading === 'apple' ? 'Εγγραφή...' : 'Συνέχεια με Apple'}
        </button>
      </div>

      {/* Links */}
      <div className="space-y-2 text-center text-sm">
        <p className="text-stone-600">
          Έχετε ήδη λογαριασμό;{' '}
          <Link href="/login" className="text-brand-700 hover:text-brand-900 font-medium">
            Σύνδεση
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}

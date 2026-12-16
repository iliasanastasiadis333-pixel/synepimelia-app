'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSent(false);

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      // Ο σύνδεσμος ανοίγει στον browser του κινητού, γι' αυτό η σελίδα δεν είναι μόνο για την εφαρμογή.
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setBusy(false);
    if (error) setError(greekError(error, 'Το email δεν στάλθηκε. Δοκιμάστε ξανά.'));
    else setSent(true);
  };

  return (
    <AuthShell title="Νέος κωδικός">
      <p className="text-muted">Γράψτε το email του λογαριασμού σας και θα σας στείλουμε σύνδεσμο για νέο κωδικό.</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={busy}
          required
        />
        {error && <Notice tone="error">{error}</Notice>}
        {sent && (
          <Notice tone="success">
            Αν υπάρχει λογαριασμός με αυτό το email, θα λάβετε σύνδεσμο σε λίγα λεπτά. Δείτε και τα ανεπιθύμητα.
          </Notice>
        )}
        <Button type="submit" block disabled={busy || !email}>
          {busy ? 'Αποστολή...' : 'Αποστολή συνδέσμου'}
        </Button>
      </form>
      <p className="text-center text-sm">
        <Link href="/login" className="font-semibold text-ink underline underline-offset-4">
          Πίσω στη σύνδεση
        </Link>
      </p>
    </AuthShell>
  );
}

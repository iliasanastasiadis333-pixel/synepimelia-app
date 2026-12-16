'use client';

import { useEffect, useState } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';

// Ανοίγει από τον σύνδεσμο του email, συνήθως στον browser του κινητού.
export default function ResetPasswordPage() {
  // null: ελέγχεται ακόμη ο σύνδεσμος. Κενό: ο σύνδεσμος δεν ισχύει.
  const [email, setEmail] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    // Ο client διαβάζει μόνος του τα στοιχεία του συνδέσμου πριν απαντήσει το getSession.
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ''));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) return setError('Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.');
    if (password !== confirm) return setError('Οι κωδικοί δεν ταιριάζουν.');

    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setError(greekError(error, 'Ο κωδικός δεν άλλαξε. Δοκιμάστε ξανά.'));
      setBusy(false);
      return;
    }
    await supabase.auth.signOut();
    setDone(true);
  };

  return (
    <AuthShell title="Νέος κωδικός">
      {done ? (
        <Notice tone="success">Ο κωδικός άλλαξε. Ανοίξτε την εφαρμογή και συνδεθείτε με τον νέο κωδικό.</Notice>
      ) : email === null ? (
        <SkeletonList rows={2} />
      ) : email === '' ? (
        <Notice tone="error">
          Ο σύνδεσμος δεν ισχύει ή έληξε. Ανοίξτε την εφαρμογή, πατήστε «Ξεχάσατε τον κωδικό;» και ζητήστε νέο.
        </Notice>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="break-words text-muted">Για τον λογαριασμό {email}</p>
          <TextField
            label="Νέος κωδικός"
            type="password"
            autoComplete="new-password"
            hint="Τουλάχιστον 6 χαρακτήρες"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={busy}
            required
          />
          <TextField
            label="Επιβεβαίωση κωδικού"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            disabled={busy}
            required
          />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" block disabled={busy || !password || !confirm}>
            {busy ? 'Αποθήκευση...' : 'Αποθήκευση'}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

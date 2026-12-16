'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';

type Mode = 'choose' | 'create' | 'join';

export default function OnboardingPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<Mode>('choose');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [inviteCode, setInviteCode] = useState<string | null>(null);

  // Ονοματεπώνυμο και ρόλος (κοινά για τις δύο φόρμες)
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'mother' | 'father' | ''>('');

  // Στοιχεία παιδιού (για τη δημιουργία υπόθεσης)
  const [childName, setChildName] = useState('');
  const [childDob, setChildDob] = useState('');

  // Κωδικός πρόσκλησης (για τον δεύτερο γονιό)
  const [code, setCode] = useState('');

  useEffect(() => {
    const check = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace('/login');
        return;
      }
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.replace('/login');
        return;
      }
      // Αν ο λογαριασμός έχει ήδη υπόθεση, πάμε κατευθείαν στη συνομιλία.
      const { data: cases, error } = await supabase.from('cases').select('id').limit(1);
      if (error) {
        setError(greekError(error.message, 'Δεν φορτώθηκε ο λογαριασμός σας.'));
        setReady(true);
        return;
      }
      if (cases && cases.length > 0) {
        router.replace('/dashboard');
        return;
      }
      setReady(true);
    };
    check();
  }, [router]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { data, error } = await supabase.rpc('create_case', {
      p_child_name: childName.trim(),
      p_child_dob: childDob || null,
      p_full_name: fullName.trim(),
      p_role: role,
    });
    setBusy(false);
    if (error) {
      setError(greekError(error.message, 'Η υπόθεση δεν δημιουργήθηκε. Δοκιμάστε ξανά.'));
      return;
    }
    const created = Array.isArray(data) ? data[0] : data;
    setInviteCode(created?.invite_code ?? '');
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await supabase.rpc('join_case', {
      p_code: code.trim(),
      p_full_name: fullName.trim(),
      p_role: role,
    });
    setBusy(false);
    if (error) {
      setError(greekError(error.message, 'Η είσοδος απέτυχε. Ελέγξτε τον κωδικό.'));
      return;
    }
    router.replace('/dashboard');
  };

  if (!ready) {
    return (
      <AuthShell title="Ένα λεπτό">
        <SkeletonList rows={2} />
      </AuthShell>
    );
  }

  // Οθόνη με τον κωδικό μετά τη δημιουργία υπόθεσης
  if (inviteCode !== null) {
    return (
      <AuthShell title="Η υπόθεση είναι έτοιμη">
        <p className="text-muted">
          Δώστε αυτόν τον κωδικό στον άλλο γονέα. Θα τον βάλει όταν κάνει εγγραφή και θα μπει στην ίδια υπόθεση.
        </p>
        <p className="rounded-xl bg-sand p-5 text-center font-mono text-3xl font-bold tracking-widest select-all">{inviteCode}</p>
        <Button block onClick={() => router.replace('/dashboard')}>
          Συνέχεια
        </Button>
      </AuthShell>
    );
  }

  if (mode === 'choose') {
    return (
      <AuthShell title="Καλώς ήρθατε">
        <p className="text-muted">Ξεκινήστε δημιουργώντας υπόθεση, ή μπείτε σε μια υπάρχουσα με κωδικό.</p>
        {error && <Notice tone="error">{error}</Notice>}
        <div className="space-y-2">
          <Button block onClick={() => setMode('create')}>
            Δημιουργία νέας υπόθεσης
          </Button>
          <Button variant="secondary" block onClick={() => setMode('join')}>
            Έχω κωδικό από τον άλλο γονέα
          </Button>
        </div>
      </AuthShell>
    );
  }

  const personFields = (
    <>
      <TextField label="Ονοματεπώνυμο" autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      <SelectField label="Είστε" value={role} onChange={(e) => setRole(e.target.value as 'mother' | 'father')} required>
        <option value="">Επιλέξτε</option>
        <option value="mother">Μητέρα</option>
        <option value="father">Πατέρας</option>
      </SelectField>
    </>
  );

  const back = (
    <Button variant="text" block onClick={() => setMode('choose')}>
      Πίσω
    </Button>
  );

  if (mode === 'create') {
    return (
      <AuthShell title="Νέα υπόθεση">
        <form onSubmit={handleCreate} className="space-y-4">
          {personFields}
          <TextField label="Όνομα παιδιού" value={childName} onChange={(e) => setChildName(e.target.value)} required />
          <TextField label="Ημερομηνία γέννησης παιδιού" type="date" value={childDob} onChange={(e) => setChildDob(e.target.value)} />
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" block disabled={busy || !fullName || !role || !childName}>
            {busy ? 'Δημιουργία...' : 'Δημιουργία υπόθεσης'}
          </Button>
          {back}
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Είσοδος με κωδικό">
      <form onSubmit={handleJoin} className="space-y-4">
        <TextField
          label="Κωδικός πρόσκλησης"
          className="font-mono tracking-widest uppercase"
          autoCapitalize="characters"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          maxLength={6}
          required
        />
        {personFields}
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" block disabled={busy || !code || !fullName || !role}>
          {busy ? 'Σύνδεση...' : 'Είσοδος στην υπόθεση'}
        </Button>
        {back}
      </form>
    </AuthShell>
  );
}

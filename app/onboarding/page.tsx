'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/AuthShell';
import { supabase } from '@/lib/supabaseClient';

type Mode = 'choose' | 'create' | 'join';

const inputClass =
  'w-full rounded-xl border border-stone-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500';
const buttonClass =
  'w-full rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-50';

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
        setError(error.message);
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
      setError(error.message);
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
      setError(error.message);
      return;
    }
    router.replace('/dashboard');
  };

  if (!ready) {
    return (
      <AuthShell title="Φόρτωση...">
        <p className="text-stone-500">Ένα λεπτό...</p>
      </AuthShell>
    );
  }

  // Οθόνη με τον κωδικό μετά τη δημιουργία υπόθεσης
  if (inviteCode !== null) {
    return (
      <AuthShell title="Η υπόθεση είναι έτοιμη">
        <div className="space-y-5">
          <p className="text-stone-700">
            Δώστε αυτόν τον κωδικό στον άλλο γονιό. Εκείνος θα τον βάλει όταν κάνει εγγραφή και θα μπει στην ίδια υπόθεση.
          </p>
          <div className="rounded-2xl bg-brand-50 p-5 text-center">
            <p className="font-mono text-3xl font-bold tracking-widest text-brand-800">{inviteCode}</p>
          </div>
          <button onClick={() => router.replace('/dashboard')} className={buttonClass}>
            Συνέχεια στη συνομιλία
          </button>
        </div>
      </AuthShell>
    );
  }

  if (mode === 'choose') {
    return (
      <AuthShell title="Καλώς ήρθατε">
        <div className="space-y-4">
          <p className="text-stone-700">Ξεκινήστε δημιουργώντας υπόθεση, ή μπείτε σε μια υπάρχουσα με κωδικό.</p>
          <button onClick={() => setMode('create')} className={buttonClass}>
            Δημιουργία νέας υπόθεσης
          </button>
          <button
            onClick={() => setMode('join')}
            className="w-full rounded-xl border border-stone-300 px-4 py-3 font-semibold text-stone-800 hover:bg-stone-50"
          >
            Έχω κωδικό από τον άλλο γονιό
          </button>
        </div>
      </AuthShell>
    );
  }

  const personFields = (
    <>
      <div>
        <label className="mb-2 block text-sm font-medium text-stone-700">Ονοματεπώνυμο</label>
        <input className={inputClass} value={fullName} onChange={(e) => setFullName(e.target.value)} required />
      </div>
      <div>
        <label className="mb-2 block text-sm font-medium text-stone-700">Είστε</label>
        <select className={inputClass} value={role} onChange={(e) => setRole(e.target.value as 'mother' | 'father')} required>
          <option value="">Επιλέξτε</option>
          <option value="mother">Μητέρα</option>
          <option value="father">Πατέρας</option>
        </select>
      </div>
    </>
  );

  if (mode === 'create') {
    return (
      <AuthShell title="Νέα υπόθεση">
        <form onSubmit={handleCreate} className="space-y-4">
          {personFields}
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">Όνομα παιδιού</label>
            <input className={inputClass} value={childName} onChange={(e) => setChildName(e.target.value)} required />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-stone-700">Ημερομηνία γέννησης παιδιού</label>
            <input type="date" className={inputClass} value={childDob} onChange={(e) => setChildDob(e.target.value)} />
          </div>
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          <button type="submit" disabled={busy || !fullName || !role || !childName} className={buttonClass}>
            {busy ? 'Δημιουργία...' : 'Δημιουργία υπόθεσης'}
          </button>
          <button type="button" onClick={() => setMode('choose')} className="w-full text-sm text-stone-600 hover:underline">
            Πίσω
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Είσοδος με κωδικό">
      <form onSubmit={handleJoin} className="space-y-4">
        <div>
          <label className="mb-2 block text-sm font-medium text-stone-700">Κωδικός πρόσκλησης</label>
          <input
            className={`${inputClass} font-mono uppercase tracking-widest`}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            required
          />
        </div>
        {personFields}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        <button type="submit" disabled={busy || !code || !fullName || !role} className={buttonClass}>
          {busy ? 'Σύνδεση...' : 'Είσοδος στην υπόθεση'}
        </button>
        <button type="button" onClick={() => setMode('choose')} className="w-full text-sm text-stone-600 hover:underline">
          Πίσω
        </button>
      </form>
    </AuthShell>
  );
}

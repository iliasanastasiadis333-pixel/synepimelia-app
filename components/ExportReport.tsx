'use client';

import { Browser } from '@capacitor/browser';
import { FileDown } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Surface } from '@/components/ui/Surface';
import { authHeaders } from '@/lib/authHeaders';
import { dateKey } from '@/lib/custodyDays';
import { greekError } from '@/lib/errors';
import { isNativeApp } from '@/lib/nativeAuth';

const SECTIONS = [
  ['messages', 'Μηνύματα', 'Με ημερομηνία, ώρα και πότε διαβάστηκαν'],
  ['expenses', 'Έξοδα και πληρωμές', 'Με το υπόλοιπο'],
  ['calendar', 'Ανταλλαγές, γιορτές και διακοπές', 'Ποιος ζήτησε και τι απαντήθηκε'],
  ['notes', 'Οι δικές μου σημειώσεις', 'Μόνο όσες γράψατε εσείς'],
] as const;

export function ExportReport({ caseId, isDemoMode }: { caseId: string; isDemoMode: boolean }) {
  const today = dateKey(new Date());
  const [from, setFrom] = useState(() => dateKey(new Date(Date.now() - 90 * 86400000)));
  const [to, setTo] = useState(today);
  const [sections, setSections] = useState<string[]>(['messages', 'expenses', 'calendar']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = (key: string) => setSections((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));

  const create = async () => {
    setError('');
    if (isDemoMode) return setError('Στη δοκιμαστική λειτουργία δεν υπάρχουν αποθηκευμένα στοιχεία για αναφορά.');
    if (sections.length === 0) return setError('Διαλέξτε τι θα έχει η αναφορά.');
    setBusy(true);
    try {
      const response = await fetch('/api/export', { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ caseId, from, to, sections }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const url = `${window.location.origin}${data.url}`;
      // Στο κινητό ανοίγει στον browser, που ξέρει να αποθηκεύει σε PDF.
      if (isNativeApp()) await Browser.open({ url });
      else window.location.href = url;
    } catch (err) {
      setError(greekError(err, 'Η αναφορά δεν δημιουργήθηκε.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <p className="px-1 text-muted">Μια αναφορά για τον δικηγόρο ή το δικαστήριο, που την αποθηκεύετε ως PDF.</p>
      <Surface className="space-y-4 p-4">
        <TextField label="Από" type="date" max={to} value={from} hint="Αφήστε το κενό για όλα από την αρχή." onChange={(e) => setFrom(e.target.value)} />
        <TextField label="Έως" type="date" max={today} value={to} onChange={(e) => setTo(e.target.value)} />
        <fieldset className="space-y-3">
          <legend className="mb-1 text-sm font-semibold">Τι θα έχει</legend>
          {SECTIONS.map(([key, label, text]) => (
            <label key={key} className="flex items-start gap-3">
              <input type="checkbox" checked={sections.includes(key)} onChange={() => toggle(key)} className="mt-0.5 h-5 w-5 flex-none accent-ink" />
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="block text-sm text-muted">{text}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && <Notice tone="error">{error}</Notice>}
        <Button block onClick={create} disabled={busy}>
          <FileDown className="h-5 w-5" aria-hidden="true" />
          {busy ? 'Ετοιμάζεται...' : 'Δημιουργία αναφοράς'}
        </Button>
      </Surface>
    </div>
  );
}

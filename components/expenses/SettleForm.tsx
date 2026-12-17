'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { dateKey } from '@/lib/custodyDays';
import { greekError } from '@/lib/errors';

export type Direction = 'paid' | 'received';

// Καταγραφή χρημάτων που δόθηκαν. Η εφαρμογή δεν μεταφέρει χρήματα.
export function SettleForm({
  direction,
  suggested,
  onSave,
  onClose,
}: {
  direction: Direction;
  suggested: number;
  onSave: (amount: number, date: string) => Promise<void>;
  onClose: () => void;
}) {
  const today = dateKey(new Date());
  const [amount, setAmount] = useState(suggested > 0 ? suggested.toFixed(2) : '');
  const [date, setDate] = useState(today);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(Number(amount) >= 0.01)) return setError('Γράψτε το ποσό.');
    if (!date || date > today) return setError('Διαλέξτε ημέρα έως σήμερα.');
    setBusy(true);
    setError('');
    try {
      await onSave(Number(amount), date);
    } catch (err) {
      setError(greekError(err, 'Η πληρωμή δεν καταγράφηκε.'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <p className="text-sm text-muted">
        {direction === 'paid'
          ? 'Καταγράψτε τα χρήματα που δώσατε. Θα μετρήσουν μόλις ο άλλος γονέας επιβεβαιώσει ότι τα έλαβε.'
          : 'Καταγράψτε τα χρήματα που λάβατε. Μετράνε αμέσως.'}{' '}
        Η εφαρμογή δεν μεταφέρει χρήματα.
      </p>
      <TextField label="Ποσό (€)" type="number" step="0.01" min="0.01" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <TextField label="Ημέρα πληρωμής" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Αποθήκευση...' : 'Καταγραφή'}
        </Button>
      </div>
    </form>
  );
}

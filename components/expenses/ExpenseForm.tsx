'use client';

import { Camera, ImageIcon, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { dateKey } from '@/lib/custodyDays';
import { greekError } from '@/lib/errors';
import { CATEGORIES, euro, type Expense } from '@/lib/expenses';
import { shrinkPhoto } from '@/lib/media';

export interface ExpenseValues {
  description: string;
  amount: number;
  category: string;
  date: string;
  receipt: Blob | null; // νέα φωτογραφία απόδειξης
  removeReceipt: boolean;
  otherShare: number; // % που αναλογεί στον άλλο γονέα
}

const SHARES = [0, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100];

// Νέο έξοδο ή διόρθωση υπάρχοντος.
export function ExpenseForm({
  expense,
  defaultShare = 50,
  onSave,
  onClose,
}: {
  expense: Expense | null;
  defaultShare?: number;
  onSave: (values: ExpenseValues) => Promise<void>;
  onClose: () => void;
}) {
  const today = dateKey(new Date());
  const [description, setDescription] = useState(expense?.description ?? '');
  const [amount, setAmount] = useState(expense ? String(expense.amount) : '');
  const [category, setCategory] = useState(expense?.category ?? 'Other');
  const [date, setDate] = useState(expense ? (expense.expense_date ?? dateKey(new Date(expense.created_at))) : today);
  const [receipt, setReceipt] = useState<{ blob: Blob; url: string } | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const [share, setShare] = useState(expense?.other_share ?? defaultShare);
  const [missing, setMissing] = useState<{ description?: string; amount?: string; date?: string }>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const hasSaved = !!expense?.has_receipt && !removeReceipt;

  useEffect(() => () => {
    if (receipt) URL.revokeObjectURL(receipt.url);
  }, [receipt]);

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const blob = await shrinkPhoto(file);
      setReceipt({ blob, url: URL.createObjectURL(blob) });
      setError('');
    } catch {
      setError('Η φωτογραφία δεν διαβάστηκε. Δοκιμάστε άλλη.');
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    const problems = {
      description: description.trim() ? undefined : 'Γράψτε τι πληρώσατε.',
      amount: value >= 0.01 ? undefined : amount ? 'Το ποσό πρέπει να είναι πάνω από το μηδέν.' : 'Γράψτε το ποσό.',
      date: date && date <= today ? undefined : 'Διαλέξτε ημέρα έως σήμερα.',
    };
    setMissing(problems);
    if (problems.description || problems.amount || problems.date) return;

    setBusy(true);
    setError('');
    try {
      await onSave({ description: description.trim(), amount: value, category, date, receipt: receipt?.blob ?? null, removeReceipt, otherShare: share });
    } catch (err) {
      setError(greekError(err, 'Αποτυχία αποθήκευσης εξόδου'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Περιγραφή" placeholder="π.χ. Σχολικά είδη" value={description} error={missing.description} onChange={(e) => setDescription(e.target.value)} />
      <TextField
        label="Ποσό (€)"
        type="number"
        step="0.01"
        min="0.01"
        inputMode="decimal"
        placeholder="0,00"
        value={amount}
        error={missing.amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <TextField label="Πότε πληρώσατε" type="date" max={today} value={date} error={missing.date} onChange={(e) => setDate(e.target.value)} />
      <SelectField
        label="Πόσο αναλογεί στον άλλο γονέα"
        hint={Number(amount) > 0 ? `Από τα ${euro(Number(amount))}, ${euro((Number(amount) * share) / 100)}.` : undefined}
        value={share}
        onChange={(e) => setShare(Number(e.target.value))}
      >
        {(SHARES.includes(share) ? SHARES : [...SHARES, share].sort((a, b) => a - b)).map((value) => (
          <option key={value} value={value}>
            {value}%{value === 50 ? ' (στη μέση)' : ''}
          </option>
        ))}
      </SelectField>
      <SelectField label="Κατηγορία" value={category} onChange={(e) => setCategory(e.target.value)}>
        {Object.entries(CATEGORIES).map(([key, value]) => (
          <option key={key} value={key}>
            {value.label}
          </option>
        ))}
      </SelectField>

      <div>
        <p className="mb-1.5 text-sm font-semibold">Απόδειξη (προαιρετικά)</p>
        {receipt || hasSaved ? (
          <div className="flex items-center gap-3 rounded-xl bg-sand p-2">
            {receipt ? (
              // eslint-disable-next-line @next/next/no-img-element -- τοπική προεπισκόπηση
              <img src={receipt.url} alt="Η απόδειξη που διαλέξατε" className="h-16 w-16 rounded-lg object-cover" />
            ) : (
              <ImageIcon className="ml-2 h-6 w-6 text-muted" aria-hidden="true" />
            )}
            <span className="flex-1 text-sm">{receipt ? 'Η φωτογραφία προστέθηκε' : 'Υπάρχει φωτογραφία απόδειξης'}</span>
            <button
              type="button"
              aria-label="Αφαίρεση απόδειξης"
              onClick={() => (receipt ? setReceipt(null) : setRemoveReceipt(true))}
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" className="flex-1" onClick={() => camera.current?.click()}>
              <Camera className="h-4 w-4" aria-hidden="true" />
              Κάμερα
            </Button>
            <Button variant="secondary" size="sm" className="flex-1" onClick={() => gallery.current?.click()}>
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
              Από τη συλλογή
            </Button>
          </div>
        )}
        <input ref={camera} type="file" accept="image/*" capture="environment" onChange={pickPhoto} className="hidden" />
        <input ref={gallery} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
      </div>

      {expense && <p className="text-sm text-muted">Μετά τη διόρθωση, το έξοδο περιμένει ξανά έγκριση.</p>}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Αποθήκευση...' : 'Αποθήκευση'}
        </Button>
      </div>
    </form>
  );
}

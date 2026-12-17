'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { List, SectionLabel } from '@/components/ui/Surface';
import { Custody, dateKey, parentLabel, parentPhrase, parentTone } from '@/lib/custody';
import { fromKey, shortDay } from '@/lib/dates';
import { greekError } from '@/lib/errors';

export interface PeriodValues {
  title: string;
  start_date: string;
  end_date: string;
  parent_id: string;
}

const TITLES = ['Χριστούγεννα', 'Πρωτοχρονιά', 'Πάσχα', 'Καλοκαίρι', 'Άλλο'];

export const periodDates = (p: { start_date: string; end_date: string }) =>
  p.start_date === p.end_date ? shortDay(fromKey(p.start_date)) : `${shortDay(fromKey(p.start_date))} – ${shortDay(fromKey(p.end_date))}`;

function PeriodForm({ custody, needsApproval, onSave, onClose }: {
  custody: Custody;
  needsApproval: boolean;
  onSave: (values: PeriodValues) => Promise<void>;
  onClose: () => void;
}) {
  const today = dateKey(new Date());
  const [kind, setKind] = useState(TITLES[0]);
  const [other, setOther] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [parent, setParent] = useState(custody.me);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = kind === 'Άλλο' ? other.trim() : kind;
    if (!title) return setError('Γράψτε τι αφορά η περίοδος.');
    if (!start || !end) return setError('Διαλέξτε από ποια έως ποια ημέρα.');
    if (end < start) return setError('Η τελευταία ημέρα είναι πριν από την πρώτη.');
    setBusy(true);
    setError('');
    try {
      await onSave({ title, start_date: start, end_date: end, parent_id: parent });
    } catch (err) {
      setError(greekError(err, 'Αποτυχία αποθήκευσης'));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <SelectField label="Τι αφορά" value={kind} onChange={(e) => setKind(e.target.value)}>
        {TITLES.map((t) => (
          <option key={t}>{t}</option>
        ))}
      </SelectField>
      {kind === 'Άλλο' && <TextField label="Περιγραφή" maxLength={60} value={other} onChange={(e) => setOther(e.target.value)} />}
      <div className="grid grid-cols-2 gap-2">
        <TextField
          label="Από"
          type="date"
          min={today}
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            if (!end || end < e.target.value) setEnd(e.target.value);
          }}
        />
        <TextField label="Έως" type="date" min={start || today} value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      <SelectField label="Το παιδί θα είναι με" value={parent} onChange={(e) => setParent(e.target.value)}>
        {custody.parents.map((p) => (
          <option key={p.id} value={p.id}>
            {parentLabel(custody, p.id)}
          </option>
        ))}
      </SelectField>
      {needsApproval && <p className="text-sm text-muted">Θα ισχύσει μόλις το εγκρίνει ο άλλος γονέας.</p>}
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Περιμένετε...' : needsApproval ? 'Αποστολή' : 'Αποθήκευση'}
        </Button>
      </div>
    </form>
  );
}

export function HolidayPeriods({
  custody,
  needsApproval,
  busy,
  onAdd,
  onAnswer,
}: {
  custody: Custody;
  needsApproval: boolean;
  busy: boolean;
  onAdd: (values: PeriodValues) => Promise<void>;
  onAnswer: (id: string, action: 'approve' | 'decline' | 'cancel') => void;
}) {
  const [adding, setAdding] = useState(false);
  const today = dateKey(new Date());
  const approved = custody.periods.filter((p) => p.end_date >= today);

  const summary = (title: string, parent: string, dates: string) => (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block text-sm text-muted">{dates}</span>
      </span>
      <span className={`min-w-20 flex-none rounded-lg px-3 py-1 text-center text-sm font-semibold ${parentTone(custody, parent)}`}>
        {parentLabel(custody, parent)}
      </span>
    </div>
  );

  return (
    <section>
      <SectionLabel>Γιορτές και διακοπές</SectionLabel>
      {custody.periodRequests.length + approved.length > 0 && (
        <List>
          {custody.periodRequests.map((p) => {
            const mine = p.proposed_by_id === custody.me;
            return (
              <li key={p.id} className="space-y-3 p-4">
                {summary(p.title, p.parent_id, periodDates(p))}
                {p.status === 'declined' ? (
                  <p className="text-sm text-danger">Ο άλλος γονέας το απέρριψε.</p>
                ) : mine ? (
                  <>
                    <p className="text-sm text-muted">Περιμένει έγκριση.</p>
                    <Button size="sm" variant="secondary" block onClick={() => onAnswer(p.id, 'cancel')} disabled={busy}>
                      Απόσυρση
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-muted">Αίτημα από {parentPhrase(custody, p.proposed_by_id, 'object')}.</p>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" onClick={() => onAnswer(p.id, 'approve')} disabled={busy}>
                        Αποδοχή
                      </Button>
                      <Button size="sm" variant="secondary" className="flex-1" onClick={() => onAnswer(p.id, 'decline')} disabled={busy}>
                        Απόρριψη
                      </Button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
          {approved.map((p) => (
            <li key={p.id} className="p-4">
              {summary(p.title, p.parent_id, periodDates(p))}
            </li>
          ))}
        </List>
      )}
      <Button variant="secondary" block className="mt-2" onClick={() => setAdding(true)}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Προσθήκη γιορτής ή διακοπών
      </Button>

      <Sheet open={adding} title="Γιορτές ή διακοπές" onClose={() => setAdding(false)}>
        <PeriodForm
          custody={custody}
          needsApproval={needsApproval}
          onClose={() => setAdding(false)}
          onSave={async (values) => {
            await onAdd(values);
            setAdding(false);
          }}
        />
      </Sheet>
    </section>
  );
}

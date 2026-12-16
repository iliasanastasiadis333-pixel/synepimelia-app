'use client';

import { ArrowLeftRight, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authHeaders } from '@/lib/authHeaders';
import { Custody, custodyParent, dateKey, EMPTY_CUSTODY, loadCustody, parentLabel, parentTone } from '@/lib/custody';
import { isDemo } from '@/lib/demo';

const DAY_NAMES = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'];
const DAY_SHORT = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σά', 'Κυ'];
const card = 'rounded-[2rem] bg-white shadow-[0_18px_40px_-28px_rgb(21_34_56/0.5)]';

export function CustodyCalendar({ caseId }: { caseId: string }) {
  const [isDemoMode] = useState(isDemo);
  const [month, setMonth] = useState(new Date());
  const [custody, setCustody] = useState<Custody>(EMPTY_CUSTODY);
  const [selected, setSelected] = useState(new Date());
  const [swapDate, setSwapDate] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<number, string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    loadCustody(caseId, isDemoMode)
      .then(setCustody)
      .catch(() => setError('Αποτυχία φόρτωσης προγράμματος'))
      .finally(() => setLoading(false));
  }, [caseId, isDemoMode]);

  const { parents, schedule } = custody;
  const hasSchedule = Object.keys(schedule).length > 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = month.getFullYear();
  const m = month.getMonth();
  const blanks = (new Date(year, m, 1).getDay() + 6) % 7;
  const days = Array.from({ length: new Date(year, m + 1, 0).getDate() }, (_, i) => new Date(year, m, i + 1));
  const selectedParent = custodyParent(custody, selected);
  const isSwapped = (d: Date) => custody.swaps.some((s) => s.original_date === dateKey(d) || s.requested_date === dateKey(d));

  const saveSchedule = async () => {
    if (!draft) return;
    setBusy(true);
    try {
      if (!isDemoMode) {
        const response = await fetch('/api/calendar/schedule', {
          method: 'PUT',
          headers: await authHeaders(),
          body: JSON.stringify({ caseId, schedule: draft }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
      }
      setCustody({ ...custody, schedule: draft });
      setDraft(null);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Αποτυχία αποθήκευσης');
    } finally {
      setBusy(false);
    }
  };

  const sendSwap = async () => {
    if (!swapDate) return;
    setBusy(true);
    setError('');
    try {
      if (!isDemoMode) {
        const response = await fetch('/api/calendar/swap-request', {
          method: 'POST',
          headers: await authHeaders(),
          body: JSON.stringify({ caseId, original_date: dateKey(selected), requested_date: swapDate }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
      }
      setNotice('Το αίτημα ανταλλαγής στάλθηκε.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Αποτυχία αποστολής αιτήματος');
    } finally {
      setSwapDate(null);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p className="rounded-2xl bg-sage-100 p-3 text-sm font-semibold text-sage-900">{notice}</p>}

      <div className={`${card} p-4`}>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setMonth(new Date(year, m - 1))} aria-label="Προηγούμενος μήνας" className="flex h-10 w-10 items-center justify-center rounded-full bg-sand">
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <h2 className="text-lg font-extrabold first-letter:uppercase">
            {month.toLocaleDateString('el-GR', { month: 'long', year: 'numeric' })}
          </h2>
          <button type="button" onClick={() => setMonth(new Date(year, m + 1))} aria-label="Επόμενος μήνας" className="flex h-10 w-10 items-center justify-center rounded-full bg-sand">
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {hasSchedule && (
          <div className="mt-4 flex justify-center gap-3">
            {parents.map((p) => (
              <span key={p.id} className={`rounded-full px-4 py-1.5 text-sm font-bold ${parentTone(custody, p.id)}`}>
                {parentLabel(custody, p.id)}
              </span>
            ))}
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-stone-500">Φόρτωση ημερολογίου...</p>
        ) : (
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {DAY_SHORT.map((d) => (
              <span key={d} className="text-center text-xs font-bold text-stone-500">{d}</span>
            ))}
            {Array.from({ length: blanks }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {days.map((d) => {
              const parent = custodyParent(custody, d);
              const active = dateKey(d) === dateKey(selected);
              return (
                <button
                  key={dateKey(d)}
                  type="button"
                  onClick={() => {
                    setSelected(d);
                    setNotice('');
                  }}
                  aria-label={`${d.toLocaleDateString('el-GR')}${parent ? `, ${parentLabel(custody, parent)}` : ''}`}
                  aria-pressed={active}
                  className={`relative flex aspect-square items-center justify-center rounded-xl text-sm font-bold ${
                    parent ? parentTone(custody, parent) : 'bg-sand text-stone-700'
                  } ${d < today ? 'opacity-40' : ''} ${active ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                >
                  {d.getDate()}
                  {isSwapped(d) && <ArrowLeftRight className="absolute right-0.5 bottom-0.5 h-3 w-3" aria-label="Ανταλλαγή" />}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className={`${card} p-5`}>
        <p className="text-sm font-semibold text-stone-500 first-letter:uppercase">
          {selected.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <p className="mt-1 text-xl font-extrabold">
          {selectedParent ? `Με: ${parentLabel(custody, selectedParent)}` : 'Δεν έχει οριστεί πρόγραμμα'}
        </p>
        {hasSchedule && selected >= today && (
          <button
            type="button"
            onClick={() => setSwapDate('')}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-800 px-4 py-3 font-bold text-white"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            Ζητήστε ανταλλαγή
          </button>
        )}
      </div>

      {!loading && parents.length === 1 && (
        <p className="px-1 text-sm text-stone-600">Το πρόγραμμα ορίζεται μόλις συνδεθεί ο δεύτερος γονέας.</p>
      )}
      {!loading && !draft && parents.length === 2 && (
        <button type="button" onClick={() => setDraft({ ...schedule })} className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 font-bold">
          {hasSchedule ? 'Αλλαγή εβδομαδιαίου προγράμματος' : 'Ορίστε το εβδομαδιαίο πρόγραμμα'}
        </button>
      )}

      {draft && (
        <div className={`${card} space-y-3 p-5`}>
          <p className="font-bold">Ποιος έχει το παιδί κάθε ημέρα της εβδομάδας;</p>
          {DAY_NAMES.map((name, day) => (
            <div key={name} className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">{name}</span>
              <div className="flex gap-1.5">
                {parents.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, [day]: p.id })}
                    aria-pressed={draft[day] === p.id}
                    className={`min-w-20 rounded-full px-3 py-1.5 text-sm font-bold ${
                      draft[day] === p.id ? parentTone(custody, p.id) : 'bg-sand text-stone-600'
                    }`}
                  >
                    {parentLabel(custody, p.id)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={saveSchedule} disabled={busy || DAY_NAMES.some((_, day) => !draft[day])} className="flex-1 rounded-2xl bg-brand-800 px-4 py-3 font-bold text-white disabled:bg-stone-400">
              {busy ? 'Αποθήκευση...' : 'Αποθήκευση'}
            </button>
            <button type="button" onClick={() => setDraft(null)} className="flex-1 rounded-2xl border border-stone-300 px-4 py-3 font-bold">
              Ακύρωση
            </button>
          </div>
        </div>
      )}

      {swapDate !== null && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-brand-950/50 sm:items-center sm:p-4">
          <div className="w-full max-w-md space-y-4 rounded-t-[2rem] bg-white p-6 sm:rounded-[2rem]">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Αίτημα ανταλλαγής</h2>
              <button type="button" onClick={() => setSwapDate(null)} aria-label="Κλείσιμο">
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <p className="rounded-2xl bg-sand p-3 text-sm">
              Δίνω την ημέρα <strong>{selected.toLocaleDateString('el-GR')}</strong>
            </p>
            <label className="block text-sm font-semibold">
              Ημέρα που θέλω στη θέση της
              <input type="date" value={swapDate} min={dateKey(today)} onChange={(e) => setSwapDate(e.target.value)} className="mt-2 w-full rounded-2xl border border-stone-300 px-4 py-3" />
            </label>
            <button type="button" onClick={sendSwap} disabled={busy || !swapDate} className="w-full rounded-2xl bg-brand-800 px-4 py-3 font-bold text-white disabled:bg-stone-400">
              {busy ? 'Αποστολή...' : 'Αποστολή αιτήματος'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

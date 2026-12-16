'use client';

import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { Surface } from '@/components/ui/Surface';
import { authHeaders } from '@/lib/authHeaders';
import { Custody, custodyParent, dateKey, EMPTY_CUSTODY, loadCustody, parentLabel, parentPhrase, parentTone, swapProblem } from '@/lib/custody';
import { longDay } from '@/lib/dates';
import { isDemo } from '@/lib/demo';
import { greekError } from '@/lib/errors';

const DAY_NAMES = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'];
const DAY_SHORT = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σά', 'Κυ'];

export function CustodyCalendar({ caseId, onSwapSent }: { caseId: string; onSwapSent?: () => void }) {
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
  const proposal = custody.proposal;
  const proposalIsMine = proposal?.proposed_by_id === custody.me;
  // Αν ο άλλος γονέας διέγραψε τον λογαριασμό του, η αλλαγή αποθηκεύεται αμέσως.
  const needsApproval = !isDemoMode && !!parents.find((p) => p.id !== custody.me)?.active;
  const swapError = swapDate ? swapProblem(custody, custody.me, dateKey(selected), swapDate) : null;
  const isSwapped = (d: Date) => custody.swaps.some((s) => s.original_date === dateKey(d) || s.requested_date === dateKey(d));

  const saveSchedule = async () => {
    if (!draft) return;
    setBusy(true);
    setNotice('');
    try {
      if (isDemoMode) {
        setCustody({ ...custody, schedule: draft });
      } else {
        const response = await fetch('/api/calendar/schedule', {
          method: 'PUT',
          headers: await authHeaders(),
          body: JSON.stringify({ caseId, schedule: draft }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setCustody(await loadCustody(caseId, false));
        if (data.pending) setNotice('Η πρόταση στάλθηκε. Θα ισχύσει μόλις την εγκρίνει ο άλλος γονέας.');
      }
      setDraft(null);
      setError('');
    } catch (err) {
      setError(greekError(err, 'Αποτυχία αποθήκευσης'));
    } finally {
      setBusy(false);
    }
  };

  const answerProposal = async (action: 'approve' | 'decline' | 'cancel') => {
    if (!proposal) return;
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const response = await fetch('/api/calendar/schedule', {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({ caseId, proposalId: proposal.id, action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setCustody(await loadCustody(caseId, false));
      setNotice(
        action === 'approve' ? 'Το νέο πρόγραμμα ισχύει.' : action === 'decline' ? 'Η πρόταση απορρίφθηκε.' : 'Η πρόταση αποσύρθηκε.'
      );
    } catch (err) {
      setError(greekError(err, 'Η απάντηση δεν στάλθηκε. Δοκιμάστε ξανά.'));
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
      onSwapSent?.();
    } catch (err) {
      setError(greekError(err, 'Αποτυχία αποστολής αιτήματος'));
    } finally {
      setSwapDate(null);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="success">{notice}</Notice>}
      {proposal?.status === 'declined' && <Notice tone="warn">Ο άλλος γονέας απέρριψε την τελευταία σας πρόταση προγράμματος.</Notice>}

      {proposal?.status === 'pending' && (
        <Surface className="space-y-3 p-4">
          <p className="font-semibold">
            {proposalIsMine
              ? 'Η πρότασή σας περιμένει έγκριση'
              : `${parentPhrase(custody, proposal.proposed_by_id, 'subject')} προτείνει νέο πρόγραμμα`}
          </p>
          <ul className="divide-y divide-line">
            {DAY_NAMES.map((name, day) => {
              const id = proposal.days[day];
              const changed = hasSchedule && schedule[day] !== id;
              return (
                <li key={name} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className={changed ? 'font-bold' : ''}>
                    {name}
                    {changed && ' (αλλάζει)'}
                  </span>
                  <span className={`min-w-20 rounded-lg px-3 py-1 text-center font-semibold ${parentTone(custody, id)}`}>
                    {parentLabel(custody, id)}
                  </span>
                </li>
              );
            })}
          </ul>
          {proposalIsMine ? (
            <Button variant="secondary" block onClick={() => answerProposal('cancel')} disabled={busy}>
              Απόσυρση πρότασης
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => answerProposal('approve')} disabled={busy}>
                Αποδοχή
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => answerProposal('decline')} disabled={busy}>
                Απόρριψη
              </Button>
            </div>
          )}
        </Surface>
      )}

      {loading ? (
        <SkeletonList rows={4} />
      ) : (
        <Surface className="p-3">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => setMonth(new Date(year, m - 1))} aria-label="Προηγούμενος μήνας" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="text-[17px] font-bold first-letter:uppercase">{month.toLocaleDateString('el-GR', { month: 'long', year: 'numeric' })}</h2>
            <button type="button" onClick={() => setMonth(new Date(year, m + 1))} aria-label="Επόμενος μήνας" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {DAY_SHORT.map((d) => (
              <span key={d} className="text-center text-xs text-muted">
                {d}
              </span>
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
                  aria-label={`${d.toLocaleDateString('el-GR')}${parent ? `, ${parentLabel(custody, parent)}` : ''}${isSwapped(d) ? ', ανταλλαγή' : ''}`}
                  aria-pressed={active}
                  className={`relative flex aspect-square items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                    parent ? parentTone(custody, parent) : 'bg-sand text-ink'
                  } ${d < today ? 'opacity-55' : ''} ${active ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                >
                  {d.getDate()}
                  {isSwapped(d) && <ArrowLeftRight className="absolute right-0.5 bottom-0.5 h-3 w-3" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {hasSchedule && (
            <div className="mt-3 flex justify-center gap-5 border-t border-line pt-3 text-sm">
              {parents.map((p) => (
                <span key={p.id} className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded ${parentTone(custody, p.id)}`} aria-hidden="true" />
                  {parentLabel(custody, p.id)}
                </span>
              ))}
            </div>
          )}
        </Surface>
      )}

      {!loading && (
        <Surface className="p-4">
          <p className="text-xs font-semibold text-muted first-letter:uppercase">{longDay(selected)}</p>
          <p className="mt-0.5 text-[22px] leading-7 font-bold">
            {selectedParent ? `Με ${parentPhrase(custody, selectedParent, 'object')}` : 'Χωρίς πρόγραμμα'}
          </p>
          {hasSchedule &&
            selected >= today &&
            (selectedParent === custody.me ? (
              <Button block className="mt-4" onClick={() => setSwapDate('')}>
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                Ζητήστε ανταλλαγή
              </Button>
            ) : (
              <p className="mt-2 text-sm text-muted">Για ανταλλαγή, διαλέξτε ημέρα που έχετε εσείς το παιδί.</p>
            ))}
        </Surface>
      )}

      {!loading && parents.length === 1 && <Notice>Το πρόγραμμα ορίζεται μόλις συνδεθεί ο δεύτερος γονέας.</Notice>}
      {!loading && !draft && parents.length === 2 && proposal?.status !== 'pending' && (
        <Button variant="secondary" block onClick={() => setDraft({ ...schedule })}>
          {hasSchedule ? 'Αλλαγή εβδομαδιαίου προγράμματος' : 'Ορίστε το εβδομαδιαίο πρόγραμμα'}
        </Button>
      )}

      {draft && (
        <Surface className="space-y-3 p-4">
          <p className="font-semibold">Ποιος έχει το παιδί κάθε ημέρα της εβδομάδας;</p>
          {needsApproval && <p className="text-sm text-muted">Το πρόγραμμα θα ισχύσει μόλις το εγκρίνει ο άλλος γονέας.</p>}
          {DAY_NAMES.map((name, day) => (
            <div key={name} className="flex items-center justify-between gap-3">
              <span className="text-sm">{name}</span>
              <div className="flex gap-1.5">
                {parents.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, [day]: p.id })}
                    aria-pressed={draft[day] === p.id}
                    className={`min-h-10 min-w-20 rounded-lg px-3 text-sm font-semibold ${
                      draft[day] === p.id ? parentTone(custody, p.id) : 'bg-sand text-muted'
                    }`}
                  >
                    {parentLabel(custody, p.id)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-2">
            <Button variant="secondary" className="flex-1" onClick={() => setDraft(null)}>
              Ακύρωση
            </Button>
            <Button className="flex-1" onClick={saveSchedule} disabled={busy || DAY_NAMES.some((_, day) => !draft[day])}>
              {busy ? 'Περιμένετε...' : needsApproval ? 'Αποστολή' : 'Αποθήκευση'}
            </Button>
          </div>
        </Surface>
      )}

      <Sheet open={swapDate !== null} title="Αίτημα ανταλλαγής" onClose={() => setSwapDate(null)}>
        <p className="rounded-xl bg-sand px-4 py-3 text-sm">
          Δίνω την ημέρα <strong>{selected.toLocaleDateString('el-GR')}</strong>
        </p>
        <TextField
          label="Ημέρα που θέλω στη θέση της"
          type="date"
          value={swapDate ?? ''}
          min={dateKey(today)}
          error={swapError ?? undefined}
          onChange={(e) => setSwapDate(e.target.value)}
        />
        <Button block onClick={sendSwap} disabled={busy || !swapDate || !!swapError}>
          {busy ? 'Αποστολή...' : 'Αποστολή αιτήματος'}
        </Button>
      </Sheet>
    </div>
  );
}

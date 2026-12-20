'use client';

import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DayActivities } from '@/components/calendar/DayActivities';
import { HolidayPeriods, type PeriodValues } from '@/components/calendar/HolidayPeriods';
import { ScheduleEditor } from '@/components/calendar/ScheduleEditor';
import { ScheduleProposal } from '@/components/calendar/ScheduleProposal';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { Surface } from '@/components/ui/Surface';
import { type Activity, type ActivityValues, activitiesOn, loadActivities } from '@/lib/activities';
import { authHeaders } from '@/lib/authHeaders';
import {
  Custody,
  custodyParent,
  dateKey,
  EMPTY_CUSTODY,
  isHandover,
  loadCustody,
  parentLabel,
  parentPhrase,
  parentTone,
  periodOn,
  swapProblem,
} from '@/lib/custody';
import { longDay } from '@/lib/dates';
import { isDemo } from '@/lib/demo';
import { greekError } from '@/lib/errors';
import { animate } from '@/lib/motion';

const DAY_SHORT = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σά', 'Κυ'];

export function CustodyCalendar({ caseId, onSwapSent }: { caseId: string; onSwapSent?: () => void }) {
  const [isDemoMode] = useState(isDemo);
  const [month, setMonth] = useState(new Date());
  const [custody, setCustody] = useState<Custody>(EMPTY_CUSTODY);
  const [selected, setSelected] = useState(new Date());
  const [swapDate, setSwapDate] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const dayCard = useRef<HTMLDivElement>(null);
  const grid = useRef<HTMLDivElement>(null);
  const turning = useRef(0); // προς τα πού αλλάζει ο μήνας (-1 ή 1)
  const swipe = useRef<{ x: number; y: number } | null>(null);

  // Ο παλιός μήνας γλιστράει έξω και ο νέος μπαίνει από την άλλη πλευρά.
  const turn = async (dir: 1 | -1) => {
    if (turning.current) return;
    turning.current = dir;
    const out = animate(grid.current, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-36 * dir}px)` }], {
      duration: 110,
      easing: 'ease-in',
      fill: 'forwards',
    });
    await out?.finished.catch(() => {});
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + dir));
  };

  useLayoutEffect(() => {
    const dir = turning.current;
    if (!dir) return;
    turning.current = 0;
    grid.current?.getAnimations().forEach((a) => a.cancel());
    animate(grid.current, [{ opacity: 0, transform: `translateX(${36 * dir}px)` }, { opacity: 1, transform: 'none' }], {
      duration: 200,
      easing: 'ease-out',
    });
  }, [month]);

  useEffect(() => {
    loadCustody(caseId, isDemoMode)
      .then(setCustody)
      .catch(() => setError('Αποτυχία φόρτωσης προγράμματος'))
      .finally(() => setLoading(false));
  }, [caseId, isDemoMode]);

  // Οι δραστηριότητες φορτώνουν χωριστά: αν αποτύχουν, το πρόγραμμα φύλαξης φαίνεται κανονικά.
  useEffect(() => {
    loadActivities(caseId, isDemoMode)
      .then(setActivities)
      .catch(() => setError('Οι δραστηριότητες του παιδιού δεν φορτώθηκαν.'));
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
  // Αν ο άλλος γονέας διέγραψε τον λογαριασμό του, η αλλαγή αποθηκεύεται αμέσως.
  const needsApproval = !isDemoMode && !!parents.find((p) => p.id !== custody.me)?.active;
  const swapError = swapDate ? swapProblem(custody, custody.me, dateKey(selected), swapDate) : null;
  const isSwapped = (d: Date) => custody.swaps.some((s) => s.original_date === dateKey(d) || s.requested_date === dateKey(d));

  const saveSchedule = async (draft: Record<number, string>, handoverTime: string) => {
    setBusy(true);
    setNotice('');
    try {
      if (isDemoMode) {
        setCustody({ ...custody, schedule: draft, handoverTime: handoverTime || null });
      } else {
        const response = await fetch('/api/calendar/schedule', {
          method: 'PUT',
          headers: await authHeaders(),
          body: JSON.stringify({ caseId, schedule: draft, handoverTime }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
        setCustody(await loadCustody(caseId, false));
        if (data.pending) setNotice('Η πρόταση στάλθηκε. Θα ισχύσει μόλις την εγκρίνει ο άλλος γονέας.');
      }
      setEditing(false);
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

  // Στέλνει αίτημα για γιορτές και διακοπές και πετάει το μήνυμα λάθους του server.
  const periodCall = async (method: 'POST' | 'PATCH', body: object) => {
    const response = await fetch('/api/calendar/periods', { method, headers: await authHeaders(), body: JSON.stringify(body) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  };

  const addPeriod = async (values: PeriodValues) => {
    setNotice('');
    if (isDemoMode) {
      setCustody({ ...custody, periods: [...custody.periods, { ...values, id: `demo-${Date.now()}`, responded_at: new Date().toISOString() }] });
      return;
    }
    const data = await periodCall('POST', { caseId, ...values });
    setCustody(await loadCustody(caseId, false));
    setNotice(data.pending ? 'Το αίτημα στάλθηκε. Θα ισχύσει μόλις το εγκρίνει ο άλλος γονέας.' : 'Η περίοδος αποθηκεύτηκε.');
  };

  const answerPeriod = async (id: string, action: 'approve' | 'decline' | 'cancel') => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      if (isDemoMode) {
        const request = custody.periodRequests.find((p) => p.id === id);
        setCustody({
          ...custody,
          periodRequests: custody.periodRequests.filter((p) => p.id !== id),
          periods: action === 'approve' && request ? [...custody.periods, { ...request, responded_at: new Date().toISOString() }] : custody.periods,
        });
      } else {
        await periodCall('PATCH', { id, action });
        setCustody(await loadCustody(caseId, false));
      }
    } catch (err) {
      setError(greekError(err, 'Η απάντηση δεν στάλθηκε. Δοκιμάστε ξανά.'));
    } finally {
      setBusy(false);
    }
  };

  // Αποθήκευση δραστηριότητας του παιδιού (νέα ή αλλαγή). Αν αποτύχει, το μήνυμα εμφανίζεται στη φόρμα.
  const saveActivity = async (values: ActivityValues, id?: string) => {
    if (isDemoMode) {
      const saved = { ...values, id: id ?? `demo-${Date.now()}` };
      setActivities(id ? activities.map((a) => (a.id === id ? saved : a)) : [...activities, saved]);
      return;
    }
    const response = await fetch('/api/activities', {
      method: id ? 'PUT' : 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ caseId, id, ...values }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    setActivities(id ? activities.map((a) => (a.id === id ? data.activity : a)) : [...activities, data.activity]);
  };

  const deleteActivity = async (id: string) => {
    if (!isDemoMode) {
      const response = await fetch('/api/activities', { method: 'DELETE', headers: await authHeaders(), body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
    }
    setActivities(activities.filter((a) => a.id !== id));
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

      {proposal?.status === 'pending' && <ScheduleProposal custody={custody} proposal={proposal} busy={busy} onAnswer={answerProposal} />}

      {loading ? (
        <SkeletonList rows={4} />
      ) : (
        <Surface className="overflow-hidden p-3">
          <div className="flex items-center justify-between">
            <button type="button" onClick={() => turn(-1)} aria-label="Προηγούμενος μήνας" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="text-[17px] font-bold first-letter:uppercase">{month.toLocaleDateString('el-GR', { month: 'long', year: 'numeric' })}</h2>
            <button type="button" onClick={() => turn(1)} aria-label="Επόμενος μήνας" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            ref={grid}
            className="mt-2 grid touch-pan-y grid-cols-7 gap-1.5"
            onPointerDown={(e) => (swipe.current = { x: e.clientX, y: e.clientY })}
            onPointerUp={(e) => {
              const from = swipe.current;
              swipe.current = null;
              if (!from) return;
              const dx = e.clientX - from.x;
              if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - from.y)) turn(dx < 0 ? 1 : -1);
            }}
          >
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
              const period = periodOn(custody, d);
              const dayActivities = activitiesOn(activities, d);
              return (
                <button
                  key={dateKey(d)}
                  type="button"
                  onClick={() => {
                    setSelected(d);
                    setNotice('');
                    animate(dayCard.current, [{ opacity: 0.35, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'ease-out' });
                    // Η κάρτα της ημέρας είναι κάτω από το ημερολόγιο· τη φέρνουμε στην οθόνη.
                    setTimeout(() => dayCard.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
                  }}
                  aria-label={`${d.toLocaleDateString('el-GR')}${parent ? `, ${parentLabel(custody, parent)}` : ''}${isSwapped(d) ? ', ανταλλαγή' : ''}${period ? `, ${period.title}` : ''}${dayActivities.length ? ', με δραστηριότητες' : ''}`}
                  aria-pressed={active}
                  className={`relative flex aspect-square items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                    parent ? parentTone(custody, parent) : 'bg-sand text-ink'
                  } ${d < today ? 'opacity-55' : ''} ${active ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                >
                  {d.getDate()}
                  {period && <span className="absolute top-1 left-1 h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />}
                  {isSwapped(d) && <ArrowLeftRight className="absolute right-0.5 bottom-0.5 h-3 w-3" aria-hidden="true" />}
                  {dayActivities.length > 0 && <span className="absolute bottom-1 left-1 h-1 w-2.5 rounded-full bg-current" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {hasSchedule && (
            <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-line pt-3 text-sm">
              {parents.map((p) => (
                <span key={p.id} className="flex items-center gap-2">
                  <span className={`h-3 w-3 rounded ${parentTone(custody, p.id)}`} aria-hidden="true" />
                  {parentLabel(custody, p.id)}
                </span>
              ))}
              {activities.length > 0 && (
                <span className="flex items-center gap-2">
                  <span className="h-1 w-2.5 rounded-full bg-ink" aria-hidden="true" />
                  Δραστηριότητες
                </span>
              )}
              {custody.periods.length > 0 && (
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
                  Γιορτές ή διακοπές
                </span>
              )}
            </div>
          )}
        </Surface>
      )}

      {!loading && (
        <div ref={dayCard} className="scroll-mb-24">
        <Surface className="p-4">
          <p className="text-xs font-semibold text-muted first-letter:uppercase">{longDay(selected)}</p>
          <p className="mt-0.5 text-[22px] leading-7 font-bold">
            {selectedParent ? `Με ${parentPhrase(custody, selectedParent, 'object')}` : 'Χωρίς πρόγραμμα'}
          </p>
          {periodOn(custody, selected) && <p className="text-sm text-muted">{periodOn(custody, selected)!.title}</p>}
          {isHandover(custody, selected) && (
            <p className="text-sm text-muted">{custody.handoverTime ? `Παράδοση στις ${custody.handoverTime}` : 'Ημέρα παράδοσης'}</p>
          )}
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
          <DayActivities date={selected} activities={activitiesOn(activities, selected)} onSave={saveActivity} onDelete={deleteActivity} />
        </Surface>
        </div>
      )}

      {!loading && parents.length === 1 && <Notice>Το πρόγραμμα ορίζεται μόλις συνδεθεί ο δεύτερος γονέας.</Notice>}
      {!loading && !editing && parents.length === 2 && proposal?.status !== 'pending' && (
        <Button variant="secondary" block onClick={() => setEditing(true)}>
          {hasSchedule ? 'Αλλαγή προγράμματος' : 'Ορίστε το εβδομαδιαίο πρόγραμμα'}
        </Button>
      )}

      {editing && (
        <ScheduleEditor custody={custody} needsApproval={needsApproval} busy={busy} onSave={saveSchedule} onClose={() => setEditing(false)} />
      )}

      {!loading && parents.length === 2 && (
        <HolidayPeriods custody={custody} needsApproval={needsApproval} busy={busy} onAdd={addPeriod} onAnswer={answerPeriod} />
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

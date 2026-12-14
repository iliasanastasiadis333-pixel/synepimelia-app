'use client';

import { ArrowLeftRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface Parent {
  id: string;
  role: 'mother' | 'father' | null;
  name: string | null;
}

interface Swap {
  requested_by_id: string;
  original_date: string;
  requested_date: string;
}

interface SwapModalState {
  isOpen: boolean;
  selectedDate: string | null;
  offeredSwapDate: string | null;
}

const DEMO_MOM = '00000000-0000-0000-0000-000000000001';
const DEMO_DAD = '00000000-0000-0000-0000-000000000002';
const DAY_NAMES = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'];
const CLOSED_MODAL: SwapModalState = { isOpen: false, selectedDate: null, offeredSwapDate: null };

// Τοπική ημερομηνία (το toISOString γυρίζει την προηγούμενη ημέρα στην Ελλάδα).
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { Authorization: `Bearer ${data.session?.access_token ?? ''}`, 'Content-Type': 'application/json' };
}

export function CustodyCalendar({ caseId }: { caseId: string }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [schedule, setSchedule] = useState<Record<number, string>>({});
  const [parents, setParents] = useState<Parent[]>([]);
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [me, setMe] = useState('');
  const [draft, setDraft] = useState<Record<number, string> | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true'
  );

  const [modal, setModal] = useState<SwapModalState>(CLOSED_MODAL);

  const [isSubmittingSwap, setIsSubmittingSwap] = useState(false);

  // Φόρτωση προγράμματος φύλαξης
  useEffect(() => {
    loadSchedule();
  }, [caseId]);

  const loadSchedule = async () => {
    try {
      setLoading(true);

      // Demo Mode: Use hard-coded schedule
      if (isDemoMode) {
        setMe(DEMO_MOM);
        setParents([
          { id: DEMO_DAD, role: 'father', name: 'Γιάννης' },
          { id: DEMO_MOM, role: 'mother', name: 'Μαρία' },
        ]);
        setSchedule({ 0: DEMO_DAD, 1: DEMO_DAD, 2: DEMO_MOM, 3: DEMO_MOM, 4: DEMO_MOM, 5: DEMO_DAD, 6: DEMO_DAD });
        setError(null);
        return;
      }

      const response = await fetch(`/api/calendar/schedule?caseId=${caseId}`, { headers: await authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      const map: Record<number, string> = {};
      data.schedule.forEach((entry: { day_of_week: number; parent_id: string }) => {
        map[entry.day_of_week] = entry.parent_id;
      });

      setMe(data.me);
      setParents(data.parents);
      setSwaps(data.swaps);
      setSchedule(map);
      setError(null);
    } catch (err) {
      console.error('Σφάλμα φόρτωσης προγράμματος:', err);
      setError('Αποτυχία φόρτωσης προγράμματος');
    } finally {
      setLoading(false);
    }
  };

  // Όνομα γονέα: ρόλος, αλλιώς το όνομά του.
  const parentLabel = (id: string) => {
    const parent = parents.find((p) => p.id === id);
    const sameRole = parents.length === 2 && parents[0].role === parents[1].role;
    if (parent?.role && !sameRole) return parent.role === 'mother' ? 'Μαμά' : 'Μπαμπάς';
    return id === me ? 'Εγώ' : parent?.name ?? 'Άλλος';
  };

  const isFirstParent = (id: string) => parents[0]?.id === id;

  const saveSchedule = async () => {
    if (!draft) return;
    if (isDemoMode) {
      setSchedule(draft);
      setDraft(null);
      return;
    }

    setSavingSchedule(true);
    try {
      const response = await fetch('/api/calendar/schedule', {
        method: 'PUT',
        headers: await authHeaders(),
        body: JSON.stringify({ caseId, schedule: draft }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setSchedule(draft);
      setDraft(null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Αποτυχία αποθήκευσης');
    } finally {
      setSavingSchedule(false);
    }
  };

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    // Μετατροπή: JS getDay() (0=Sunday) σε schema format (0=Monday)
    const jsDay = new Date(date.getFullYear(), date.getMonth(), 1).getDay();
    return (jsDay + 6) % 7;
  };

  // Εβδομαδιαίο πρόγραμμα, με τις εγκεκριμένες ανταλλαγές από πάνω.
  const getCustodyParent = (date: Date): string | undefined => {
    const key = dateKey(date);
    let parent: string | undefined = schedule[(date.getDay() + 6) % 7];
    for (const swap of swaps) {
      if (swap.original_date === key) parent = parents.find((p) => p.id !== swap.requested_by_id)?.id ?? parent;
      else if (swap.requested_date === key) parent = swap.requested_by_id;
    }
    return parent;
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isPast = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
  };

  const handleSwapClick = (date: Date) => {
    setModal({ isOpen: true, selectedDate: dateKey(date), offeredSwapDate: null });
  };

  const handleSubmitSwap = async () => {
    if (!modal.selectedDate || !modal.offeredSwapDate) {
      setError('Επιλέξτε και τις δύο ημερομηνίες');
      return;
    }

    setIsSubmittingSwap(true);
    try {
      // Demo Mode: Just simulate success
      if (isDemoMode) {
        await new Promise(r => setTimeout(r, 600));
      } else {
        const response = await fetch('/api/calendar/swap-request', {
          method: 'POST',
          headers: await authHeaders(),
          body: JSON.stringify({ caseId, original_date: modal.selectedDate, requested_date: modal.offeredSwapDate }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error);
      }

      setModal(CLOSED_MODAL);
      setError(null);
      alert('Το αίτημα ανταλλαγής στάλθηκε.');
    } catch (err) {
      console.error('Σφάλμα αιτήματος:', err);
      setModal(CLOSED_MODAL);
      setError(err instanceof Error ? err.message : 'Αποτυχία αποστολής αιτήματος');
    } finally {
      setIsSubmittingSwap(false);
    }
  };

  const daysInMonth = getDaysInMonth(currentMonth);
  const firstDay = getFirstDayOfMonth(currentMonth);
  const days = [];

  // Γεμίσματα για ημέρες του προηγούμενου μήνα
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }

  // Ημέρες του τρέχοντος μήνα
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), i));
  }

  const monthName = currentMonth.toLocaleDateString('el-GR', { month: 'long', year: 'numeric' });
  const hasSchedule = Object.keys(schedule).length > 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center gap-2 mb-6">
        <button
          onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1))}
          className="px-2 sm:px-4 py-2 text-sm sm:text-base border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50"
        >
          <ChevronLeft className="inline h-4 w-4" aria-label="Προηγούμενος μήνας" />
          <span className="hidden sm:inline"> Προηγούμενος</span>
        </button>
        <h2 className="text-base sm:text-xl font-bold text-stone-900 capitalize text-center">{monthName}</h2>
        <button
          onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1))}
          className="px-2 sm:px-4 py-2 text-sm sm:text-base border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50"
        >
          <span className="hidden sm:inline">Επόμενος </span>
          <ChevronRight className="inline h-4 w-4" aria-label="Επόμενος μήνας" />
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        {hasSchedule &&
          parents.map((p) => (
            <div key={p.id} className="flex items-center gap-2">
              <div
                className={`w-6 h-6 border-2 rounded ${
                  isFirstParent(p.id) ? 'bg-brand-100 border-brand-300' : 'bg-coral-100 border-coral-300'
                }`}
              ></div>
              <span>{parentLabel(p.id)}</span>
            </div>
          ))}
        {!loading && !draft && parents.length === 2 && (
          <button onClick={() => setDraft({ ...schedule })} className="font-semibold text-brand-700 underline">
            {hasSchedule ? 'Αλλαγή προγράμματος' : 'Ορίστε το εβδομαδιαίο πρόγραμμα'}
          </button>
        )}
        {!loading && parents.length === 1 && (
          <p className="text-stone-600">Το πρόγραμμα ορίζεται μόλις συνδεθεί ο δεύτερος γονέας.</p>
        )}
      </div>

      {/* Weekly schedule editor */}
      {draft && (
        <div className="space-y-2 rounded-lg border border-stone-200 bg-stone-50 p-4">
          <p className="text-sm font-semibold text-stone-900">Ποιος έχει το παιδί κάθε ημέρα της εβδομάδας;</p>
          {DAY_NAMES.map((name, day) => (
            <label key={name} className="flex items-center justify-between gap-3 text-sm">
              <span>{name}</span>
              <select
                value={draft[day] ?? ''}
                onChange={(e) => setDraft({ ...draft, [day]: e.target.value })}
                className="rounded-lg border border-stone-300 bg-white px-3 py-2"
              >
                <option value="" disabled>
                  Επιλέξτε
                </option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {parentLabel(p.id)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <div className="flex gap-2 pt-2">
            <button
              onClick={saveSchedule}
              disabled={savingSchedule || DAY_NAMES.some((_, day) => !draft[day])}
              className="flex-1 rounded-lg bg-brand-600 px-4 py-2 text-white disabled:bg-stone-400"
            >
              {savingSchedule ? 'Αποθήκευση...' : 'Αποθήκευση'}
            </button>
            <button onClick={() => setDraft(null)} className="flex-1 rounded-lg border border-stone-300 px-4 py-2">
              Ακύρωση
            </button>
          </div>
        </div>
      )}

      {/* Calendar */}
      {loading ? (
        <div className="text-center py-8 text-stone-500">Φόρτωση ημερολογίου...</div>
      ) : (
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {/* Days of week headers */}
          {['Δευ', 'Τρί', 'Τετ', 'Πέ', 'Παρ', 'Σάβ', 'Κυρ'].map(day => (
            <div key={day} className="text-center font-bold text-stone-700 py-2 text-sm">
              {day}
            </div>
          ))}

          {/* Calendar days */}
          {days.map((date, idx) => {
            if (!date) {
              return <div key={`empty-${idx}`} className="aspect-square"></div>;
            }

            const parentId = getCustodyParent(date);
            const isParent1 = parentId ? isFirstParent(parentId) : false;
            const isToday_ = isToday(date);
            const isPast_ = isPast(date);

            const bgClass = !parentId
              ? 'bg-white border-stone-200'
              : isParent1 ? 'bg-brand-50 border-brand-300' : 'bg-coral-50 border-coral-300';
            const textClass = !parentId ? 'text-stone-700' : isParent1 ? 'text-brand-900' : 'text-coral-900';

            return (
              <div
                key={date.toISOString()}
                className={`aspect-square p-1 sm:p-2 border-2 rounded-lg cursor-pointer transition hover:shadow-md ${bgClass} ${
                  isToday_ ? 'ring-4 ring-ink' : ''
                } ${isPast_ ? 'opacity-60' : ''}`}
                onClick={() => !isPast_ && handleSwapClick(date)}
              >
                <div className={`text-xs font-bold ${textClass} mb-1`}>
                  {date.getDate()}
                </div>
                <div className={`text-xs font-semibold ${textClass}`}>
                  {parentId ? `${parentLabel(parentId).slice(0, 2)}.` : ''}
                </div>
                {!isPast_ && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSwapClick(date);
                    }}
                    aria-label="Αίτημα ανταλλαγής"
                    className="text-xs mt-1 px-1 py-0.5 bg-white/70 rounded text-brand-700 hover:bg-white transition whitespace-nowrap"
                  >
                    <ArrowLeftRight className="inline h-3 w-3" aria-hidden="true" />
                    <span className="hidden sm:inline"> Αλλαγή</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Swap Modal */}
      {modal.isOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-stone-900">Αίτημα ανταλλαγής</h2>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Ημέρα που δίνω</label>
              <input
                type="date"
                value={modal.selectedDate || ''}
                disabled
                className="w-full px-3 py-2 border border-stone-300 rounded-lg bg-stone-50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">Ημέρα που θέλω στη θέση της</label>
              <input
                type="date"
                value={modal.offeredSwapDate || ''}
                onChange={(e) => setModal({ ...modal, offeredSwapDate: e.target.value })}
                className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <button
                onClick={handleSubmitSwap}
                disabled={isSubmittingSwap}
                className="flex-1 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 disabled:bg-stone-400 transition"
              >
                {isSubmittingSwap ? 'Αποστολή...' : 'Αποστολή Αιτήματος'}
              </button>
              <button
                onClick={() => setModal(CLOSED_MODAL)}
                className="flex-1 px-4 py-2 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50"
              >
                Ακύρωση
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

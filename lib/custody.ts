import { authHeaders } from '@/lib/authHeaders';
import { dateKey, type Period, type Swap } from '@/lib/custodyDays';
import { DEMO_DAD, DEMO_MOM } from '@/lib/demo';

export { alternates, custodyParent, dateKey, isHandover, periodOn, scheduleSlot, swapProblem, weekBlock, type Period, type Swap } from '@/lib/custodyDays';

export interface Parent {
  id: string;
  role: 'mother' | 'father' | null;
  name: string | null;
  active?: boolean; // false: ο λογαριασμός του έχει διαγραφεί
}

export interface Proposal {
  id: string;
  proposed_by_id: string;
  days: string[]; // 7 ή 14 ημέρες, από Δευτέρα (βλ. CustodyDays)
  handover_time: string | null;
  status: 'pending' | 'declined';
}

// Αίτημα για γιορτές ή διακοπές που δεν έχει εγκριθεί.
export interface PeriodRequest extends Period {
  proposed_by_id: string;
  status: 'pending' | 'declined';
}

export interface Custody {
  me: string;
  parents: Parent[];
  schedule: Record<number, string>; // 0 = Δευτέρα
  swaps: Swap[];
  periods: Period[]; // εγκεκριμένες γιορτές και διακοπές
  periodRequests: PeriodRequest[];
  handoverTime: string | null;
  proposal?: Proposal | null; // αλλαγή προγράμματος προς έγκριση
}

export const EMPTY_CUSTODY: Custody = { me: '', parents: [], schedule: {}, swaps: [], periods: [], periodRequests: [], handoverTime: null };

const inDays = (n: number) => dateKey(new Date(Date.now() + 86400000 * n));

export async function loadCustody(caseId: string, demo: boolean): Promise<Custody> {
  if (demo) {
    return {
      me: DEMO_MOM,
      parents: [
        { id: DEMO_DAD, role: 'father', name: 'Γιάννης' },
        { id: DEMO_MOM, role: 'mother', name: 'Μαρία' },
      ],
      schedule: { 0: DEMO_DAD, 1: DEMO_DAD, 2: DEMO_MOM, 3: DEMO_MOM, 4: DEMO_MOM, 5: DEMO_DAD, 6: DEMO_DAD },
      swaps: [],
      periods: [{ id: 'period-1-demo', title: 'Χριστούγεννα', start_date: inDays(7), end_date: inDays(10), parent_id: DEMO_MOM }],
      periodRequests: [
        { id: 'period-2-demo', title: 'Πρωτοχρονιά', start_date: inDays(14), end_date: inDays(16), parent_id: DEMO_DAD, proposed_by_id: DEMO_DAD, status: 'pending' },
      ],
      handoverTime: '18:00',
    };
  }

  const response = await fetch(`/api/calendar/schedule?caseId=${caseId}`, { headers: await authHeaders() });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  const schedule: Record<number, string> = {};
  data.schedule.forEach((entry: { day_of_week: number; parent_id: string }) => {
    schedule[entry.day_of_week] = entry.parent_id;
  });
  return {
    me: data.me,
    parents: data.parents,
    schedule,
    swaps: data.swaps,
    periods: data.periods,
    periodRequests: data.periodRequests,
    handoverTime: data.handoverTime,
    proposal: data.proposal,
  };
}

// Ρόλος του γονέα, αλλιώς το όνομά του.
export function parentLabel({ parents, me }: Custody, id: string) {
  const parent = parents.find((p) => p.id === id);
  const sameRole = parents.length === 2 && parents[0].role === parents[1].role;
  if (parent?.role && !sameRole) return parent.role === 'mother' ? 'Μαμά' : 'Μπαμπάς';
  return id === me ? 'Εγώ' : (parent?.name ?? 'Άλλος');
}

// Ο πρώτος γονέας της υπόθεσης είναι navy, ο δεύτερος sage, σε κάθε οθόνη.
export const parentTone = ({ parents }: Custody, id: string) =>
  parents[0]?.id === id ? 'bg-ink text-white' : 'bg-sage-300 text-ink';

// Ο γονέας με το σωστό άρθρο: «με τη Μαμά», «από τον Μπαμπά», «Η Μαμά ζητά».
export function parentPhrase(custody: Custody, id: string, form: 'subject' | 'object') {
  const label = parentLabel(custody, id);
  if (label === 'Μαμά') return form === 'subject' ? 'Η Μαμά' : 'τη Μαμά';
  if (label === 'Μπαμπάς') return form === 'subject' ? 'Ο Μπαμπάς' : 'τον Μπαμπά';
  if (id === custody.me) return form === 'subject' ? 'Εσείς' : 'εσάς';
  return label === 'Άλλος' ? (form === 'subject' ? 'Ο άλλος γονέας' : 'τον άλλο γονέα') : label;
}

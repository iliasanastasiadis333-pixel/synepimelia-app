import { authHeaders } from '@/lib/authHeaders';
import { DEMO_DAD, DEMO_MOM } from '@/lib/demo';

export interface Parent {
  id: string;
  role: 'mother' | 'father' | null;
  name: string | null;
}

export interface Swap {
  requested_by_id: string;
  original_date: string;
  requested_date: string;
}

export interface Custody {
  me: string;
  parents: Parent[];
  schedule: Record<number, string>; // 0 = Δευτέρα
  swaps: Swap[];
}

export const EMPTY_CUSTODY: Custody = { me: '', parents: [], schedule: {}, swaps: [] };

// Τοπική ημερομηνία (το toISOString γυρίζει την προηγούμενη ημέρα στην Ελλάδα).
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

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
    };
  }

  const response = await fetch(`/api/calendar/schedule?caseId=${caseId}`, { headers: await authHeaders() });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);

  const schedule: Record<number, string> = {};
  data.schedule.forEach((entry: { day_of_week: number; parent_id: string }) => {
    schedule[entry.day_of_week] = entry.parent_id;
  });
  return { me: data.me, parents: data.parents, schedule, swaps: data.swaps };
}

// Εβδομαδιαίο πρόγραμμα, με τις εγκεκριμένες ανταλλαγές από πάνω.
export function custodyParent({ schedule, swaps, parents }: Custody, date: Date): string | undefined {
  const key = dateKey(date);
  let parent: string | undefined = schedule[(date.getDay() + 6) % 7];
  for (const swap of swaps) {
    if (swap.original_date === key) parent = parents.find((p) => p.id !== swap.requested_by_id)?.id ?? parent;
    else if (swap.requested_date === key) parent = swap.requested_by_id;
  }
  return parent;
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

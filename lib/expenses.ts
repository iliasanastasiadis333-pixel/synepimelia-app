import { Bus, GraduationCap, HeartPulse, Shirt, Utensils, Tag } from 'lucide-react';
import { authHeaders } from '@/lib/authHeaders';
import { CATEGORY_LABELS } from '@/lib/categories';
import { dateKey } from '@/lib/custodyDays';
import { DEMO_DAD, DEMO_MOM } from '@/lib/demo';

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paid_by_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  expense_date?: string | null; // τα παλιά έξοδα δεν έχουν
  has_receipt?: boolean;
  other_share?: number; // % που αναλογεί σε όποιον ΔΕΝ πλήρωσε (προεπιλογή 50)
  approved_by_id?: string | null;
}

// Χρήματα που έδωσε ο ένας γονέας στον άλλο.
export interface Settlement {
  id: string;
  from_id: string;
  to_id: string;
  amount: number;
  paid_on: string;
  status: 'pending' | 'confirmed' | 'rejected';
  created_at: string;
}

export interface Ledger {
  me: string;
  expenses: Expense[];
  settlements: Settlement[];
}

export const EMPTY_LEDGER: Ledger = { me: '', expenses: [], settlements: [] };

export const CATEGORIES: Record<string, { label: string; Icon: typeof Tag }> = {
  Education: { label: CATEGORY_LABELS.Education, Icon: GraduationCap },
  Healthcare: { label: CATEGORY_LABELS.Healthcare, Icon: HeartPulse },
  Activities: { label: CATEGORY_LABELS.Activities, Icon: Bus },
  Clothing: { label: CATEGORY_LABELS.Clothing, Icon: Shirt },
  Food: { label: CATEGORY_LABELS.Food, Icon: Utensils },
  Other: { label: CATEGORY_LABELS.Other, Icon: Tag },
};

export const euro = (n: number) => n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR' });

export const paidOn = (e: Expense) => new Date(e.expense_date ? `${e.expense_date}T00:00:00` : e.created_at);

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();
const dayAgo = (d: number) => dateKey(new Date(Date.now() - d * 86400000));

function demoLedger(): Ledger {
  const row = (id: string, description: string, amount: number, category: string, paid_by_id: string, status: Expense['status'], ago: number): Expense => ({
    id,
    description,
    amount,
    category,
    paid_by_id,
    status,
    created_at: daysAgo(ago),
    expense_date: dayAgo(ago),
    approved_by_id: status === 'approved' ? (paid_by_id === DEMO_MOM ? DEMO_DAD : DEMO_MOM) : null,
  });
  return {
    me: DEMO_MOM,
    expenses: [
      row('demo-3', 'Παπούτσια γυμναστικής', 42, 'Clothing', DEMO_DAD, 'pending', 1),
      row('demo-2', 'Παιδίατρος', 85, 'Healthcare', DEMO_MOM, 'approved', 2),
      row('demo-1', 'Φροντιστήριο αγγλικών', 120.5, 'Education', DEMO_DAD, 'approved', 5),
      row('demo-0', 'Κολυμβητήριο', 60, 'Activities', DEMO_MOM, 'approved', 9),
    ],
    settlements: [],
  };
}

export async function loadLedger(caseId: string, demo: boolean): Promise<Ledger> {
  if (demo) return demoLedger();
  const response = await fetch(`/api/expenses?caseId=${caseId}`, { headers: await authHeaders() });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return { me: data.me, expenses: data.expenses, settlements: data.settlements };
}

// Το μερίδιό μου σε ένα έξοδο, από 0 έως 100.
export const myShare = (e: Expense, userId: string) => (e.paid_by_id === userId ? 100 - (e.other_share ?? 50) : (e.other_share ?? 50));

// Κάθε εγκεκριμένο έξοδο μοιράζεται με το ποσοστό του και οι επιβεβαιωμένες πληρωμές το εξοφλούν.
export function balance({ expenses, settlements }: Pick<Ledger, 'expenses' | 'settlements'>, userId: string) {
  let mine = 0;
  let other = 0;
  let difference = 0;
  for (const e of expenses) {
    if (e.status !== 'approved') continue;
    const share = (e.other_share ?? 50) / 100;
    if (e.paid_by_id === userId) {
      mine += e.amount;
      difference += e.amount * share;
    } else {
      other += e.amount;
      difference -= e.amount * share;
    }
  }
  for (const s of settlements) {
    if (s.status !== 'confirmed') continue;
    if (s.from_id === userId) difference += s.amount;
    else difference -= s.amount;
  }
  difference = Math.round(difference * 100) / 100;
  return {
    mine,
    other,
    difference, // θετικό: σας χρωστούν
    amount: Math.abs(difference),
    label: difference > 0 ? 'Σας οφείλει ο άλλος γονέας' : difference < 0 ? 'Οφείλετε στον άλλο γονέα' : 'Είστε πάτσι',
  };
}

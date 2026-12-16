import { Bus, GraduationCap, HeartPulse, Shirt, Utensils, Tag } from 'lucide-react';
import { DEMO_DAD, DEMO_MOM } from '@/lib/demo';
import { supabase } from '@/lib/supabaseClient';

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paid_by_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  approved_by_id?: string;
}

export const CATEGORIES: Record<string, { label: string; Icon: typeof Tag }> = {
  Education: { label: 'Εκπαίδευση', Icon: GraduationCap },
  Healthcare: { label: 'Υγεία', Icon: HeartPulse },
  Activities: { label: 'Δραστηριότητες', Icon: Bus },
  Clothing: { label: 'Ένδυση', Icon: Shirt },
  Food: { label: 'Τροφή', Icon: Utensils },
  Other: { label: 'Άλλα', Icon: Tag },
};

export const euro = (n: number) => n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR' });

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

export async function loadExpenses(caseId: string, demo: boolean): Promise<Expense[]> {
  if (demo) {
    return [
      { id: 'demo-3', description: 'Παπούτσια γυμναστικής', amount: 42, category: 'Clothing', paid_by_id: DEMO_DAD, status: 'pending', created_at: daysAgo(1) },
      { id: 'demo-2', description: 'Παιδίατρος', amount: 85, category: 'Healthcare', paid_by_id: DEMO_MOM, status: 'approved', created_at: daysAgo(2), approved_by_id: DEMO_DAD },
      { id: 'demo-1', description: 'Φροντιστήριο αγγλικών', amount: 120.5, category: 'Education', paid_by_id: DEMO_DAD, status: 'approved', created_at: daysAgo(5), approved_by_id: DEMO_MOM },
      { id: 'demo-0', description: 'Κολυμβητήριο', amount: 60, category: 'Activities', paid_by_id: DEMO_MOM, status: 'approved', created_at: daysAgo(9), approved_by_id: DEMO_DAD },
    ];
  }

  const { data, error } = await supabase
    .from('expenses')
    .select('*')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((e) => ({ ...e, amount: Number(e.amount) }));
}

// Τα εγκεκριμένα έξοδα μοιράζονται στη μέση.
export function balance(expenses: Expense[], userId: string) {
  let mine = 0;
  let other = 0;
  for (const e of expenses) {
    if (e.status !== 'approved') continue;
    if (e.paid_by_id === userId) mine += e.amount;
    else other += e.amount;
  }
  const difference = (mine - other) / 2;
  return {
    mine,
    other,
    amount: Math.abs(difference),
    label: difference > 0 ? 'Σας οφείλει ο άλλος γονέας' : difference < 0 ? 'Οφείλετε στον άλλο γονέα' : 'Είστε πάτσι',
  };
}

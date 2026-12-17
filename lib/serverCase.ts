import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { CustodyDays } from '@/lib/custodyDays';

// Κοινός έλεγχος για τα API: ποιος είναι ο χρήστης και αν ανήκει στην υπόθεση.
export const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export interface CaseParent {
  id: string;
  role: 'mother' | 'father' | null;
  name: string | null;
  active: boolean; // χωρίς προφίλ: ο λογαριασμός έχει διαγραφεί
}

export async function getUserId(request: NextRequest): Promise<string | null> {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) return null;
  const { data, error } = await admin.auth.getUser(header.substring(7));
  return error || !data.user ? null : data.user.id;
}

// Οι γονείς της υπόθεσης, ή null αν ο χρήστης δεν είναι ένας από αυτούς.
export async function getCaseParents(caseId: string, userId: string): Promise<CaseParent[] | null> {
  const { data } = await admin.from('cases').select('parent1_id, parent2_id').eq('id', caseId).maybeSingle();
  if (!data || (data.parent1_id !== userId && data.parent2_id !== userId)) return null;

  const ids = [data.parent1_id, data.parent2_id].filter(Boolean) as string[];
  const { data: profiles } = await admin.from('profiles').select('user_id, full_name, role').in('user_id', ids);

  return ids.map((id) => {
    const profile = profiles?.find((p) => p.user_id === id);
    return { id, role: profile?.role ?? null, name: profile?.full_name ?? null, active: !!profile };
  });
}

// Εβδομαδιαίο πρόγραμμα και εγκεκριμένες ανταλλαγές, όπως τα υπολογίζει το ημερολόγιο.
export async function getCustodyDays(caseId: string, parents: CaseParent[]): Promise<CustodyDays> {
  const [schedule, swaps, periods] = await Promise.all([
    admin.from('custody_schedule').select('day_of_week, parent_id').eq('case_id', caseId),
    admin
      .from('swap_requests')
      .select('requested_by_id, original_date, requested_date, responded_at')
      .eq('case_id', caseId)
      .eq('status', 'approved')
      .order('responded_at', { ascending: true }),
    admin
      .from('custody_periods')
      .select('id, title, start_date, end_date, parent_id, responded_at')
      .eq('case_id', caseId)
      .eq('status', 'approved')
      .order('start_date', { ascending: true }),
  ]);
  if (schedule.error || swaps.error || periods.error) throw schedule.error ?? swaps.error ?? periods.error;

  return {
    parents,
    schedule: Object.fromEntries((schedule.data ?? []).map((row) => [row.day_of_week, row.parent_id])),
    swaps: swaps.data ?? [],
    periods: periods.data ?? [],
  };
}

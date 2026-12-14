import { NextRequest } from 'next/server';
import { createClient } from '@supabase/supabase-js';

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
    return { id, role: profile?.role ?? null, name: profile?.full_name ?? null };
  });
}

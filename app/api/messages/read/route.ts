import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';

// «Διαβάστηκε»: γράφεται μία φορά, την πρώτη φορά που ο παραλήπτης βλέπει τη συνομιλία.
// Ο server αλλάζει μόνο αυτή την ώρα· το ίδιο το μήνυμα μένει όπως είναι.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// POST { case_id }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);
  const body = await request.json().catch(() => null);
  const caseId = body?.case_id;
  if (typeof caseId !== 'string' || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const { error } = await admin
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('case_id', caseId)
    .neq('sender_id', userId)
    .is('read_at', null);
  if (error) {
    console.error('Mark read failed:', error);
    return fail('Αποτυχία', 500);
  }
  return NextResponse.json({ success: true });
}

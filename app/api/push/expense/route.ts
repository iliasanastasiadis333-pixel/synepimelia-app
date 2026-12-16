import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';

// Τα έξοδα γράφονται από την εφαρμογή απευθείας στη βάση. Εδώ ο server διαβάζει
// το έξοδο και αποφασίζει ποιον πρέπει να ειδοποιήσει.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  if (typeof body?.expenseId !== 'string') return fail('Missing expenseId', 400);

  const { data: expense } = await admin.from('expenses').select('case_id, paid_by_id, status').eq('id', body.expenseId).maybeSingle();
  if (!expense) return fail('Not found', 404);
  const parents = await getCaseParents(expense.case_id, userId);
  if (!parents) return fail('Forbidden', 403);

  if (expense.status === 'pending' && expense.paid_by_id === userId) {
    notify(parents.find((p) => p.id !== userId)?.id, 'Νέο έξοδο περιμένει την έγκρισή σας.');
  } else if (expense.status !== 'pending' && expense.paid_by_id !== userId) {
    notify(expense.paid_by_id, expense.status === 'approved' ? 'Το έξοδό σας εγκρίθηκε.' : 'Το έξοδό σας απορρίφθηκε.');
  }
  return NextResponse.json({ success: true });
}

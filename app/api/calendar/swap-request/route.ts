import { NextRequest, NextResponse } from 'next/server';
import { swapProblem } from '@/lib/custodyDays';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getCustodyDays, getUserId } from '@/lib/serverCase';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));

// GET ?caseId= : τα αιτήματα ανταλλαγής της υπόθεσης.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId) return fail('Missing caseId', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);

  const { data, error } = await admin
    .from('swap_requests')
    .select('*')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Swap list failed:', error);
    return fail('Αποτυχία φόρτωσης αιτημάτων', 500);
  }

  return NextResponse.json({ me: userId, parents, requests: data });
}

// POST { caseId, original_date, requested_date } : νέο αίτημα.
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const { caseId, original_date, requested_date } = body ?? {};
  if (!caseId || !isDate(original_date) || !isDate(requested_date)) return fail('Επιλέξτε και τις δύο ημερομηνίες.', 400);
  if (original_date === requested_date) return fail('Οι δύο ημερομηνίες πρέπει να διαφέρουν.', 400);

  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);
  if (parents.length < 2) return fail('Πρέπει πρώτα να συνδεθεί ο δεύτερος γονέας.', 400);

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(new Date());
  if (original_date < today || requested_date < today) return fail('Οι ημερομηνίες έχουν περάσει.', 400);

  try {
    const problem = swapProblem(await getCustodyDays(caseId, parents), userId, original_date, requested_date);
    if (problem) return fail(problem, 400);
  } catch (err) {
    console.error('Swap check failed:', err);
    return fail('Αποτυχία αποστολής αιτήματος', 500);
  }

  const { error } = await admin
    .from('swap_requests')
    .insert({ case_id: caseId, requested_by_id: userId, original_date, requested_date, status: 'pending' });
  if (error) {
    if (error.code === '23505') return fail('Υπάρχει ήδη αίτημα σε αναμονή για αυτή την ημέρα.', 409);
    console.error('Swap create failed:', error);
    return fail('Αποτυχία αποστολής αιτήματος', 500);
  }

  notify(parents.find((p) => p.id !== userId)?.id, 'Νέο αίτημα ανταλλαγής ημέρας περιμένει απάντηση.');
  return NextResponse.json({ success: true }, { status: 201 });
}

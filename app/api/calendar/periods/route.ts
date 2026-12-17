import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';

// Γιορτές και διακοπές. Ισχύουν μόνο αφού τις εγκρίνει ο άλλος γονέας.
// Για να αλλάξει μια εγκεκριμένη περίοδος, στέλνεται νέα για τις ίδιες ημέρες.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));

// POST { caseId, title, start_date, end_date, parent_id }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const { caseId, start_date, end_date, parent_id } = body ?? {};
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 60) : '';
  if (typeof caseId !== 'string' || !title) return fail('Γράψτε τι αφορά η περίοδος.', 400);
  if (!isDate(start_date) || !isDate(end_date) || end_date < start_date) return fail('Οι ημερομηνίες δεν είναι σωστές.', 400);
  if (end_date < todayInAthens()) return fail('Η περίοδος έχει περάσει.', 400);
  if (Date.parse(end_date) - Date.parse(start_date) > 92 * 86400000) return fail('Η περίοδος μπορεί να είναι έως 3 μήνες.', 400);

  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);
  const other = parents.find((p) => p.id !== userId);
  if (!other) return fail('Πρέπει πρώτα να συνδεθεί ο δεύτερος γονέας.', 400);
  if (!parents.some((p) => p.id === parent_id)) return fail('Διαλέξτε γονέα.', 400);

  const { data: waiting, error: readError } = await admin
    .from('custody_periods')
    .select('id')
    .eq('case_id', caseId)
    .eq('status', 'pending')
    .lte('start_date', end_date)
    .gte('end_date', start_date);
  if (readError) return fail('Αποτυχία αποθήκευσης', 500);
  if (waiting.length) return fail('Υπάρχει ήδη αίτημα σε αναμονή για αυτές τις ημέρες.', 409);

  // Αν ο άλλος γονέας διέγραψε τον λογαριασμό του, δεν υπάρχει ποιος να εγκρίνει.
  const status = other.active ? 'pending' : 'approved';
  const { error } = await admin.from('custody_periods').insert({
    case_id: caseId,
    title,
    start_date,
    end_date,
    parent_id,
    proposed_by_id: userId,
    status,
    responded_at: status === 'approved' ? new Date().toISOString() : null,
  });
  if (error) {
    console.error('Period create failed:', error);
    return fail('Αποτυχία αποθήκευσης', 500);
  }

  if (status === 'pending') notify(other.id, 'Νέο αίτημα για γιορτές ή διακοπές περιμένει απάντηση.');
  return NextResponse.json({ success: true, pending: status === 'pending' }, { status: 201 });
}

// PATCH { id, action: 'approve' | 'decline' | 'cancel' }
export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const { id, action } = body ?? {};
  if (typeof id !== 'string' || !['approve', 'decline', 'cancel'].includes(action)) return fail('Μη έγκυρη απάντηση.', 400);

  const { data: period } = await admin.from('custody_periods').select('case_id, proposed_by_id, status').eq('id', id).maybeSingle();
  if (!period || !(await getCaseParents(period.case_id, userId))) return fail('Το αίτημα δεν βρέθηκε.', 404);

  const mine = period.proposed_by_id === userId;
  if (action === 'cancel' && !mine) return fail('Μόνο όποιος έστειλε το αίτημα μπορεί να το αποσύρει.', 403);
  if (action !== 'cancel' && mine) return fail('Μόνο ο άλλος γονέας μπορεί να απαντήσει.', 403);

  const status = action === 'approve' ? 'approved' : action === 'decline' ? 'declined' : 'cancelled';
  const { data, error } = await admin
    .from('custody_periods')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');
  if (error) {
    console.error('Period respond failed:', error);
    return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
  }
  if (!data.length) return fail('Το αίτημα έχει ήδη απαντηθεί.', 409);

  if (status !== 'cancelled') {
    notify(period.proposed_by_id, status === 'approved' ? 'Το αίτημα για γιορτές ή διακοπές εγκρίθηκε.' : 'Το αίτημα για γιορτές ή διακοπές απορρίφθηκε.');
  }
  return NextResponse.json({ success: true });
}

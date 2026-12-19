import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';

// Έξοδα και αποδείξεις. Όλες οι εγγραφές περνούν από εδώ:
// - διορθώνει και διαγράφει μόνο όποιος πλήρωσε, και μόνο πριν εγκριθεί το έξοδο
// - εγκρίνει ή απορρίπτει μόνο ο άλλος γονέας
const BUCKET = 'chat-files';
const MAX_BYTES = 4 * 1024 * 1024;
const CATEGORIES = ['Education', 'Healthcare', 'Activities', 'Clothing', 'Food', 'Other'];
const COLUMNS = 'id, case_id, description, amount, category, paid_by_id, status, approved_by_id, expense_date, receipt_path, other_share, created_at';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

async function findExpense(id: string, userId: string) {
  const { data } = await admin.from('expenses').select(COLUMNS).eq('id', id).maybeSingle();
  if (!data) return null;
  const parents = await getCaseParents(data.case_id, userId);
  return parents ? { expense: data, parents } : null;
}

// GET ?caseId= : έξοδα και εξοφλήσεις.  GET ?receipt=id : προσωρινός σύνδεσμος της απόδειξης.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const receipt = request.nextUrl.searchParams.get('receipt');
  if (receipt) {
    const found = await findExpense(receipt, userId);
    if (!found?.expense.receipt_path) return fail('Δεν υπάρχει απόδειξη.', 404);
    const signed = await admin.storage.from(BUCKET).createSignedUrl(found.expense.receipt_path, 3600);
    if (signed.error) return fail('Δεν φορτώθηκε η απόδειξη.', 500);
    return NextResponse.json({ url: signed.data.signedUrl });
  }

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId) return fail('Missing caseId', 400);
  if (!(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const [expenses, settlements] = await Promise.all([
    admin.from('expenses').select(COLUMNS).eq('case_id', caseId).order('created_at', { ascending: false }),
    admin.from('settlements').select('id, from_id, to_id, amount, paid_on, status, created_at').eq('case_id', caseId).order('created_at', { ascending: false }),
  ]);
  if (expenses.error || settlements.error) {
    console.error('Expense list failed:', expenses.error ?? settlements.error);
    return fail('Αποτυχία φόρτωσης εξόδων', 500);
  }

  return NextResponse.json({
    me: userId,
    expenses: expenses.data.map(({ receipt_path, ...e }) => ({ ...e, amount: Number(e.amount), has_receipt: !!receipt_path })),
    settlements: settlements.data.map((s) => ({ ...s, amount: Number(s.amount) })),
  });
}

// POST (FormData) { case_id | id, description, amount, category, date, other_share?, receipt?, remove_receipt? }
// Χωρίς id δημιουργεί νέο έξοδο, με id το διορθώνει και ξαναζητά έγκριση.
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const form = await request.formData().catch(() => null);
  if (!form) return fail('Μη έγκυρο αίτημα.', 400);
  const id = String(form.get('id') ?? '');
  const description = String(form.get('description') ?? '').trim().slice(0, 255);
  const amount = Math.round(Number(form.get('amount')) * 100) / 100;
  const category = String(form.get('category') ?? 'Other');
  const date = String(form.get('date') ?? '');
  const receipt = form.get('receipt');
  const otherShare = Number(form.get('other_share') ?? 50);
  if (!Number.isInteger(otherShare) || otherShare < 0 || otherShare > 100) return fail('Το ποσοστό δεν είναι έγκυρο.', 400);

  if (!description) return fail('Γράψτε τι πληρώσατε.', 400);
  if (!(amount >= 0.01 && amount < 1000000)) return fail('Το ποσό δεν είναι έγκυρο.', 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) || date > todayInAthens()) {
    return fail('Η ημερομηνία πληρωμής δεν είναι έγκυρη.', 400);
  }

  try {
    const found = id ? await findExpense(id, userId) : null;
    if (id && !found) return fail('Το έξοδο δεν βρέθηκε.', 404);
    if (found && found.expense.paid_by_id !== userId) return fail('Διορθώνει μόνο όποιος πλήρωσε.', 403);
    if (found && found.expense.status === 'approved') return fail('Το έξοδο έχει εγκριθεί και δεν αλλάζει.', 409);

    const caseId = found ? found.expense.case_id : String(form.get('case_id') ?? '');
    const parents = found ? found.parents : await getCaseParents(caseId, userId);
    if (!parents) return fail('Forbidden', 403);

    let uploaded: string | null = null;
    if (receipt instanceof Blob && receipt.size > 0) {
      if (receipt.size > MAX_BYTES) return fail('Η φωτογραφία είναι πολύ μεγάλη.', 413);
      const bytes = new Uint8Array(await receipt.arrayBuffer());
      if (!(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff)) return fail('Η απόδειξη πρέπει να είναι φωτογραφία.', 415);
      uploaded = `${caseId}/${userId}/receipt-${crypto.randomUUID()}.jpg`;
      const upload = await admin.storage.from(BUCKET).upload(uploaded, bytes, { contentType: 'image/jpeg' });
      if (upload.error) {
        console.error('Receipt upload failed:', upload.error);
        return fail('Η φωτογραφία δεν ανέβηκε. Δοκιμάστε ξανά.', 500);
      }
    }

    const previous = found?.expense.receipt_path ?? null;
    const receipt_path = uploaded ?? (form.get('remove_receipt') === 'true' ? null : previous);
    const values = { description, amount, category: CATEGORIES.includes(category) ? category : 'Other', expense_date: date, receipt_path, other_share: otherShare };

    // Το neq('status', 'approved') δεν αφήνει διόρθωση αν εγκρίθηκε στο μεταξύ.
    const result = found
      ? await admin.from('expenses').update({ ...values, status: 'pending', approved_by_id: null }).eq('id', id).neq('status', 'approved').select('id')
      : await admin.from('expenses').insert({ ...values, case_id: caseId, paid_by_id: userId, status: 'pending' }).select('id');

    if (result.error || !result.data?.length) {
      if (uploaded) await admin.storage.from(BUCKET).remove([uploaded]);
      if (!result.error) return fail('Το έξοδο έχει εγκριθεί και δεν αλλάζει.', 409);
      console.error('Expense save failed:', result.error);
      return fail('Αποτυχία αποθήκευσης εξόδου', 500);
    }
    if (previous && previous !== receipt_path) await admin.storage.from(BUCKET).remove([previous]);

    notify(
      parents.find((p) => p.id !== userId)?.id,
      found ? 'Ένα έξοδο διορθώθηκε και περιμένει την έγκρισή σας.' : 'Νέο έξοδο περιμένει την έγκρισή σας.'
    );
    return NextResponse.json({ success: true }, { status: found ? 200 : 201 });
  } catch (err) {
    console.error('Expense save failed:', err);
    return fail('Αποτυχία αποθήκευσης εξόδου', 500);
  }
}

// PATCH { id, action: 'approve' | 'reject', amount, share } : το ποσό και το ποσοστό που είδε όποιος απαντά.
export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const { id, action, amount, share } = body ?? {};
  if (typeof id !== 'string' || (action !== 'approve' && action !== 'reject')) return fail('Μη έγκυρη απάντηση.', 400);

  const found = await findExpense(id, userId);
  if (!found) return fail('Το έξοδο δεν βρέθηκε.', 404);
  const { expense } = found;
  if (expense.paid_by_id === userId) return fail('Μόνο ο άλλος γονέας μπορεί να απαντήσει.', 403);
  if (expense.status !== 'pending') return fail('Το έξοδο έχει ήδη απαντηθεί.', 409);
  if (Number(expense.amount) !== amount || (share !== undefined && share !== expense.other_share)) return fail('Το έξοδο άλλαξε στο μεταξύ. Δείτε το ξανά.', 409);

  const status = action === 'approve' ? 'approved' : 'rejected';
  const { data, error } = await admin
    .from('expenses')
    .update(
      status === 'approved'
        ? { status, approved_by_id: userId, approved_at: new Date().toISOString() }
        : { status, approved_by_id: null }
    )
    .eq('id', id)
    .eq('status', 'pending')
    .eq('amount', expense.amount)
    .eq('other_share', expense.other_share)
    .select('id');
  if (error) {
    console.error('Expense respond failed:', error);
    return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
  }
  if (!data.length) return fail('Το έξοδο άλλαξε στο μεταξύ. Δείτε το ξανά.', 409);

  notify(expense.paid_by_id, status === 'approved' ? 'Το έξοδό σας εγκρίθηκε.' : 'Το έξοδό σας απορρίφθηκε.');
  return NextResponse.json({ success: true });
}

// DELETE ?id=
export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return fail('Missing id', 400);
  const found = await findExpense(id, userId);
  if (!found) return fail('Το έξοδο δεν βρέθηκε.', 404);
  if (found.expense.paid_by_id !== userId) return fail('Διαγράφει μόνο όποιος πλήρωσε.', 403);

  const { data, error } = await admin.from('expenses').delete().eq('id', id).neq('status', 'approved').select('id');
  if (error) {
    console.error('Expense delete failed:', error);
    return fail('Αποτυχία διαγραφής', 500);
  }
  if (!data.length) return fail('Το έξοδο έχει εγκριθεί και δεν διαγράφεται.', 409);
  if (found.expense.receipt_path) await admin.storage.from(BUCKET).remove([found.expense.receipt_path]);
  return NextResponse.json({ success: true });
}

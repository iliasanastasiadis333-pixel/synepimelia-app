import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';

// Εξοφλήσεις. «Πλήρωσα» περιμένει επιβεβαίωση από όποιον τα έλαβε·
// «Έλαβα» ισχύει αμέσως, αφού το δηλώνει εκείνος που θα έχανε από ένα λάθος.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

// POST { caseId, amount, date, direction: 'paid' | 'received' }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const { caseId, date, direction } = body ?? {};
  const amount = Math.round(Number(body?.amount) * 100) / 100;
  if (typeof caseId !== 'string' || (direction !== 'paid' && direction !== 'received')) return fail('Μη έγκυρο αίτημα.', 400);
  if (!(amount >= 0.01 && amount < 1000000)) return fail('Το ποσό δεν είναι έγκυρο.', 400);
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) || date > todayInAthens()) {
    return fail('Η ημερομηνία πληρωμής δεν είναι έγκυρη.', 400);
  }

  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);
  const other = parents.find((p) => p.id !== userId);
  if (!other) return fail('Πρέπει πρώτα να συνδεθεί ο δεύτερος γονέας.', 400);

  // Αν ο άλλος γονέας διέγραψε τον λογαριασμό του, δεν υπάρχει ποιος να επιβεβαιώσει.
  const confirmed = direction === 'received' || !other.active;
  const { error } = await admin.from('settlements').insert({
    case_id: caseId,
    from_id: direction === 'paid' ? userId : other.id,
    to_id: direction === 'paid' ? other.id : userId,
    amount,
    paid_on: date,
    status: confirmed ? 'confirmed' : 'pending',
  });
  if (error) {
    console.error('Settlement create failed:', error);
    return fail('Η πληρωμή δεν καταγράφηκε.', 500);
  }

  notify(
    other.id,
    direction === 'paid' ? 'Ο άλλος γονέας δηλώνει ότι σας πλήρωσε. Επιβεβαιώστε.' : 'Ο άλλος γονέας κατέγραψε ότι έλαβε την πληρωμή σας.'
  );
  return NextResponse.json({ success: true }, { status: 201 });
}

// PATCH { id, action: 'confirm' | 'reject' } : απαντά όποιος τα έλαβε.
export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const { id, action } = body ?? {};
  if (typeof id !== 'string' || (action !== 'confirm' && action !== 'reject')) return fail('Μη έγκυρη απάντηση.', 400);

  const { data: row } = await admin.from('settlements').select('case_id, from_id, to_id, status').eq('id', id).maybeSingle();
  if (!row || !(await getCaseParents(row.case_id, userId))) return fail('Η πληρωμή δεν βρέθηκε.', 404);
  if (row.to_id !== userId) return fail('Απαντά μόνο όποιος έλαβε τα χρήματα.', 403);

  const status = action === 'confirm' ? 'confirmed' : 'rejected';
  const { data, error } = await admin
    .from('settlements')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');
  if (error) return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
  if (!data.length) return fail('Η πληρωμή έχει ήδη απαντηθεί.', 409);

  notify(row.from_id, status === 'confirmed' ? 'Η πληρωμή σας επιβεβαιώθηκε.' : 'Η πληρωμή σας δεν επιβεβαιώθηκε.');
  return NextResponse.json({ success: true });
}

// DELETE ?id= : όποιος δήλωσε «πλήρωσα» το αποσύρει, όσο δεν έχει απαντηθεί.
export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const id = request.nextUrl.searchParams.get('id');
  if (!id) return fail('Missing id', 400);
  const { data, error } = await admin
    .from('settlements')
    .delete()
    .eq('id', id)
    .eq('from_id', userId)
    .eq('status', 'pending')
    .select('id');
  if (error) return fail('Αποτυχία διαγραφής', 500);
  if (!data.length) return fail('Η πληρωμή δεν μπορεί πια να αποσυρθεί.', 409);
  return NextResponse.json({ success: true });
}

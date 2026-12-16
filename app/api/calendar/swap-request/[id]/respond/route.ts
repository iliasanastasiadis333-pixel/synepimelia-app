import { NextRequest, NextResponse } from 'next/server';
import { swapProblem } from '@/lib/custodyDays';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getCustodyDays, getUserId } from '@/lib/serverCase';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// PUT { status: 'approved' | 'declined', response_notes? } : απαντά ο άλλος γονέας.
// PUT { status: 'cancelled' } : ο ίδιος ο αιτών παίρνει πίσω το αίτημα.
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== 'approved' && status !== 'declined' && status !== 'cancelled') return fail('Μη έγκυρη απάντηση.', 400);

  const { data: swap } = await admin
    .from('swap_requests')
    .select('case_id, requested_by_id, original_date, requested_date, status')
    .eq('id', id)
    .maybeSingle();
  if (!swap) return fail('Το αίτημα δεν βρέθηκε.', 404);

  const parents = await getCaseParents(swap.case_id, userId);
  if (!parents) return fail('Forbidden', 403);
  if (status === 'cancelled') {
    if (swap.requested_by_id !== userId) return fail('Μόνο όποιος έστειλε το αίτημα μπορεί να το ακυρώσει.', 403);
  } else if (swap.requested_by_id === userId) {
    return fail('Μόνο ο άλλος γονέας μπορεί να απαντήσει.', 403);
  }
  if (swap.status !== 'pending') return fail('Το αίτημα έχει ήδη απαντηθεί.', 400);

  // Από τότε που στάλθηκε μπορεί να άλλαξε το πρόγραμμα ή να εγκρίθηκε άλλη ανταλλαγή.
  if (status === 'approved') {
    try {
      const custody = await getCustodyDays(swap.case_id, parents);
      if (swapProblem(custody, swap.requested_by_id, swap.original_date, swap.requested_date)) {
        return fail('Το πρόγραμμα άλλαξε από τότε και η ανταλλαγή δεν ισχύει πια. Απορρίψτε το αίτημα.', 409);
      }
    } catch (err) {
      console.error('Swap check failed:', err);
      return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
    }
  }

  const { error } = await admin
    .from('swap_requests')
    .update({
      status,
      response_notes: typeof body.response_notes === 'string' ? body.response_notes.trim().slice(0, 500) || null : null,
      responded_by_id: userId,
      responded_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('status', 'pending');
  if (error) {
    console.error('Swap respond failed:', error);
    return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
  }

  if (status !== 'cancelled') {
    notify(swap.requested_by_id, status === 'approved' ? 'Το αίτημα ανταλλαγής εγκρίθηκε.' : 'Το αίτημα ανταλλαγής απορρίφθηκε.');
  }
  return NextResponse.json({ success: true });
}

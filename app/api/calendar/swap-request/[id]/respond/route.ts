import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// PUT { status: 'approved' | 'declined', response_notes? } : απαντά ο άλλος γονέας.
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const status = body?.status;
  if (status !== 'approved' && status !== 'declined') return fail('Μη έγκυρη απάντηση.', 400);

  const { data: swap } = await admin
    .from('swap_requests')
    .select('case_id, requested_by_id, status')
    .eq('id', id)
    .maybeSingle();
  if (!swap) return fail('Το αίτημα δεν βρέθηκε.', 404);

  const parents = await getCaseParents(swap.case_id, userId);
  if (!parents || swap.requested_by_id === userId) return fail('Μόνο ο άλλος γονέας μπορεί να απαντήσει.', 403);
  if (swap.status !== 'pending') return fail('Το αίτημα έχει ήδη απαντηθεί.', 400);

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

  return NextResponse.json({ success: true });
}

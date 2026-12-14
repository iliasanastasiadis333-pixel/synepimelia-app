import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// GET ?caseId= : εβδομαδιαίο πρόγραμμα, γονείς και εγκεκριμένες ανταλλαγές.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId) return fail('Missing caseId', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);

  const [schedule, swaps] = await Promise.all([
    admin.from('custody_schedule').select('day_of_week, parent_id').eq('case_id', caseId),
    admin
      .from('swap_requests')
      .select('requested_by_id, original_date, requested_date')
      .eq('case_id', caseId)
      .eq('status', 'approved')
      .order('responded_at', { ascending: true }),
  ]);

  if (schedule.error || swaps.error) {
    console.error('Schedule load failed:', schedule.error ?? swaps.error);
    return fail('Αποτυχία φόρτωσης προγράμματος', 500);
  }

  return NextResponse.json({ me: userId, parents, schedule: schedule.data, swaps: swaps.data });
}

// PUT { caseId, schedule: { "0": parentId, ... "6": parentId } } (0 = Δευτέρα)
export async function PUT(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const caseId: string | undefined = body?.caseId;
  if (!caseId) return fail('Missing caseId', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);
  if (parents.length < 2) return fail('Πρέπει πρώτα να συνδεθεί ο δεύτερος γονέας.', 400);

  const rows = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    case_id: caseId,
    day_of_week: day,
    parent_id: body.schedule?.[day] as string,
  }));
  if (rows.some((row) => !parents.some((p) => p.id === row.parent_id))) {
    return fail('Ορίστε γονέα για όλες τις ημέρες.', 400);
  }

  const { data: previous, error: readError } = await admin
    .from('custody_schedule')
    .select('case_id, day_of_week, parent_id')
    .eq('case_id', caseId);
  if (readError) return fail('Αποτυχία αποθήκευσης προγράμματος', 500);

  const { error: deleteError } = await admin.from('custody_schedule').delete().eq('case_id', caseId);
  if (deleteError) return fail('Αποτυχία αποθήκευσης προγράμματος', 500);

  const { error: insertError } = await admin.from('custody_schedule').insert(rows);
  if (insertError) {
    console.error('Schedule save failed:', insertError);
    if (previous?.length) await admin.from('custody_schedule').insert(previous);
    return fail('Αποτυχία αποθήκευσης προγράμματος', 500);
  }

  return NextResponse.json({ success: true });
}

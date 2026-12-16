import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, CaseParent, getCaseParents, getCustodyDays, getUserId } from '@/lib/serverCase';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

// PGRST205 / 42P01: ο πίνακας προτάσεων δεν έχει δημιουργηθεί ακόμη στη βάση.
const noTable = (error: { code?: string } | null) => error?.code === 'PGRST205' || error?.code === '42P01';

// Η τελευταία πρόταση, όσο περιμένει απάντηση. Την απορριμμένη τη βλέπει μόνο όποιος την έστειλε.
async function latestProposal(caseId: string, userId: string) {
  const { data, error } = await admin
    .from('schedule_proposals')
    .select('id, proposed_by_id, days, status')
    .eq('case_id', caseId)
    .order('created_at', { ascending: false })
    .limit(1);
  if (error && !noTable(error)) throw error;

  const latest = data?.[0];
  if (!latest) return null;
  if (latest.status === 'pending') return latest;
  return latest.status === 'declined' && latest.proposed_by_id === userId ? latest : null;
}

// Αντικαθιστά το εβδομαδιαίο πρόγραμμα. Αν αποτύχει, μένει το προηγούμενο.
async function writeSchedule(caseId: string, days: string[]) {
  const { data: previous, error: readError } = await admin
    .from('custody_schedule')
    .select('case_id, day_of_week, parent_id')
    .eq('case_id', caseId);
  if (readError) throw readError;

  const { error: deleteError } = await admin.from('custody_schedule').delete().eq('case_id', caseId);
  if (deleteError) throw deleteError;

  const rows = days.map((parent_id, day_of_week) => ({ case_id: caseId, day_of_week, parent_id }));
  const { error: insertError } = await admin.from('custody_schedule').insert(rows);
  if (insertError) {
    if (previous?.length) await admin.from('custody_schedule').insert(previous);
    throw insertError;
  }
}

// GET ?caseId= : πρόγραμμα, γονείς, εγκεκριμένες ανταλλαγές και πρόταση αλλαγής.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId) return fail('Missing caseId', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);

  try {
    const [custody, proposal] = await Promise.all([getCustodyDays(caseId, parents), latestProposal(caseId, userId)]);
    const schedule = Object.entries(custody.schedule).map(([day, parent_id]) => ({ day_of_week: Number(day), parent_id }));
    return NextResponse.json({ me: userId, parents, schedule, swaps: custody.swaps, proposal });
  } catch (err) {
    console.error('Schedule load failed:', err);
    return fail('Αποτυχία φόρτωσης προγράμματος', 500);
  }
}

const otherParent = (parents: CaseParent[], userId: string) => parents.find((p) => p.id !== userId);

// PUT { caseId, schedule: { "0": parentId, ... "6": parentId } } (0 = Δευτέρα)
// Ισχύει μόνο αφού το εγκρίνει ο άλλος γονέας.
export async function PUT(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const caseId: string | undefined = body?.caseId;
  if (!caseId) return fail('Missing caseId', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);
  if (parents.length < 2) return fail('Πρέπει πρώτα να συνδεθεί ο δεύτερος γονέας.', 400);

  const days = [0, 1, 2, 3, 4, 5, 6].map((day) => body.schedule?.[day] as string);
  if (days.some((id) => !parents.some((p) => p.id === id))) return fail('Ορίστε γονέα για όλες τις ημέρες.', 400);

  try {
    const current = await getCustodyDays(caseId, parents);
    if (days.every((id, day) => current.schedule[day] === id)) return fail('Δεν αλλάξατε κάτι στο πρόγραμμα.', 400);

    // Αν ο άλλος γονέας διέγραψε τον λογαριασμό του, δεν υπάρχει ποιος να εγκρίνει.
    if (!otherParent(parents, userId)?.active) {
      await writeSchedule(caseId, days);
      const { error } = await admin.from('schedule_proposals').delete().eq('case_id', caseId).eq('status', 'pending');
      if (error && !noTable(error)) console.error('Proposal cleanup failed:', error);
      return NextResponse.json({ success: true, pending: false });
    }

    const proposal = await latestProposal(caseId, userId);
    if (proposal?.status === 'pending' && proposal.proposed_by_id !== userId) {
      return fail('Υπάρχει ήδη πρόταση του άλλου γονέα. Απαντήστε πρώτα σε αυτή.', 409);
    }
    if (proposal?.status === 'pending') return fail('Η προηγούμενη πρότασή σας περιμένει ακόμη απάντηση.', 409);

    const { error } = await admin
      .from('schedule_proposals')
      .insert({ case_id: caseId, proposed_by_id: userId, days, status: 'pending' });
    if (error) throw error;
    notify(otherParent(parents, userId)?.id, 'Νέο εβδομαδιαίο πρόγραμμα περιμένει την έγκρισή σας.');
    return NextResponse.json({ success: true, pending: true });
  } catch (err) {
    console.error('Schedule save failed:', err);
    return fail('Αποτυχία αποθήκευσης προγράμματος', 500);
  }
}

// PATCH { caseId, proposalId, action: 'approve' | 'decline' | 'cancel' }
export async function PATCH(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Unauthorized', 401);

  const body = await request.json().catch(() => null);
  const { caseId, proposalId, action } = body ?? {};
  if (!caseId || !proposalId || !['approve', 'decline', 'cancel'].includes(action)) return fail('Μη έγκυρη απάντηση.', 400);
  const parents = await getCaseParents(caseId, userId);
  if (!parents) return fail('Forbidden', 403);

  const { data: proposal } = await admin
    .from('schedule_proposals')
    .select('proposed_by_id, days, status')
    .eq('id', proposalId)
    .eq('case_id', caseId)
    .maybeSingle();
  if (!proposal) return fail('Η πρόταση δεν βρέθηκε.', 404);
  if (proposal.status !== 'pending') return fail('Η πρόταση έχει ήδη απαντηθεί.', 400);

  const mine = proposal.proposed_by_id === userId;
  if (action === 'cancel' && !mine) return fail('Μόνο όποιος έστειλε την πρόταση μπορεί να την αποσύρει.', 403);
  if (action !== 'cancel' && mine) return fail('Μόνο ο άλλος γονέας μπορεί να απαντήσει.', 403);

  const status = action === 'approve' ? 'approved' : action === 'decline' ? 'declined' : 'cancelled';
  // Το eq('status', 'pending') δεν αφήνει δύο απαντήσεις στην ίδια πρόταση.
  const { data: updated, error } = await admin
    .from('schedule_proposals')
    .update({ status, responded_at: new Date().toISOString() })
    .eq('id', proposalId)
    .eq('status', 'pending')
    .select('id');
  if (error) {
    console.error('Proposal respond failed:', error);
    return fail('Αποτυχία αποθήκευσης της απάντησης', 500);
  }
  if (!updated?.length) return fail('Η πρόταση έχει ήδη απαντηθεί.', 400);

  if (status === 'approved') {
    try {
      await writeSchedule(caseId, proposal.days);
    } catch (err) {
      console.error('Schedule save failed:', err);
      await admin.from('schedule_proposals').update({ status: 'pending', responded_at: null }).eq('id', proposalId);
      return fail('Αποτυχία αποθήκευσης προγράμματος', 500);
    }
  }

  if (status !== 'cancelled') {
    notify(proposal.proposed_by_id, status === 'approved' ? 'Το πρόγραμμα που προτείνατε εγκρίθηκε.' : 'Το πρόγραμμα που προτείνατε απορρίφθηκε.');
  }
  return NextResponse.json({ success: true });
}

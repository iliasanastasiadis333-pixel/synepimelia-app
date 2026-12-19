import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Αναφορά μηνύματος και αποκλεισμός του άλλου γονέα.

const adminClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

// Ο συνδεδεμένος χρήστης και ο άλλος γονέας της υπόθεσης, ή η απάντηση σφάλματος.
async function authorize(request: NextRequest, caseId: unknown) {
  const header = request.headers.get('authorization');
  if (!header?.startsWith('Bearer ')) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  const supabase = adminClient();
  const { data, error } = await supabase.auth.getUser(header.substring(7));
  if (error || !data.user) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }

  if (typeof caseId !== 'string' || !caseId) {
    return { response: NextResponse.json({ error: 'Missing case_id' }, { status: 400 }) };
  }

  const userId = data.user.id;
  const { data: caseRow } = await supabase
    .from('cases')
    .select('parent1_id, parent2_id')
    .eq('id', caseId)
    .maybeSingle();

  if (!caseRow || (caseRow.parent1_id !== userId && caseRow.parent2_id !== userId)) {
    return { response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }

  const otherId: string | null =
    caseRow.parent1_id === userId ? caseRow.parent2_id : caseRow.parent1_id;

  return { supabase, userId, caseId, otherId };
}

const failed = (error: unknown) => {
  console.error('Chat safety error:', error);
  return NextResponse.json({ error: 'Η ενέργεια απέτυχε. Δοκιμάστε ξανά.' }, { status: 500 });
};

export async function GET(request: NextRequest) {
  const auth = await authorize(request, request.nextUrl.searchParams.get('case_id'));
  if ('response' in auth) return auth.response;
  const { supabase, userId, caseId, otherId } = auth;

  const { data, error } = await supabase
    .from('user_blocks')
    .select('blocked_id')
    .eq('case_id', caseId)
    .eq('blocker_id', userId);
  if (error) return failed(error);

  const profile = otherId ? await supabase.from('profiles').select('full_name').eq('user_id', otherId).maybeSingle() : null;
  return NextResponse.json({ hasOtherParent: !!otherId, otherName: profile?.data?.full_name ?? '', blocked: data.length > 0 });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const auth = await authorize(request, body?.case_id);
  if ('response' in auth) return auth.response;
  const { supabase, userId, caseId, otherId } = auth;

  if (body.action === 'report') {
    const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 1000) : '';
    if (!reason) {
      return NextResponse.json({ error: 'Γράψτε τον λόγο της αναφοράς' }, { status: 400 });
    }

    const { data: message } = await supabase
      .from('messages')
      .select('id, sender_id, content')
      .eq('id', body.message_id)
      .eq('case_id', caseId)
      .maybeSingle();

    if (!message || message.sender_id === userId) {
      return NextResponse.json({ error: 'Το μήνυμα δεν βρέθηκε' }, { status: 404 });
    }

    const { error } = await supabase.from('message_reports').upsert(
      {
        case_id: caseId,
        message_id: message.id,
        reporter_id: userId,
        reported_user_id: message.sender_id,
        reason,
        message_content: message.content,
      },
      { onConflict: 'message_id,reporter_id' }
    );
    if (error) return failed(error);
    return NextResponse.json({ success: true });
  }

  if (body.action === 'block') {
    if (!otherId) {
      return NextResponse.json({ error: 'Δεν έχει συνδεθεί ακόμη ο άλλος γονέας' }, { status: 400 });
    }
    const { error } = await supabase
      .from('user_blocks')
      .upsert(
        { case_id: caseId, blocker_id: userId, blocked_id: otherId },
        { onConflict: 'case_id,blocker_id,blocked_id' }
      );
    if (error) return failed(error);
    return NextResponse.json({ success: true });
  }

  if (body.action === 'unblock') {
    const { error } = await supabase
      .from('user_blocks')
      .delete()
      .eq('case_id', caseId)
      .eq('blocker_id', userId);
    if (error) return failed(error);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}

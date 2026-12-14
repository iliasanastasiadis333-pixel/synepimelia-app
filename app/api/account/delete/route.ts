import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const adminClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

// Removes everything that is tied to this user's identity:
// - their own messages, expenses, swap requests and payments (deleted)
// - references in rows they approved/responded to/uploaded (cleared)
// - their profile (name and role)
// Then the auth account itself is scrubbed and soft-deleted.
async function purgeUserData(supabase: ReturnType<typeof adminClient>, userId: string) {
  const steps: Array<{ name: string; run: () => PromiseLike<{ error: unknown }> }> = [
    { name: 'messages', run: () => supabase.from('messages').delete().eq('sender_id', userId) },
    { name: 'expenses', run: () => supabase.from('expenses').delete().eq('paid_by_id', userId) },
    { name: 'swap_requests', run: () => supabase.from('swap_requests').delete().eq('requested_by_id', userId) },
    { name: 'payment_history', run: () => supabase.from('payment_history').delete().or(`from_parent_id.eq.${userId},to_parent_id.eq.${userId}`) },
    { name: 'expenses.approved_by', run: () => supabase.from('expenses').update({ approved_by_id: null }).eq('approved_by_id', userId) },
    { name: 'swap_requests.responded_by', run: () => supabase.from('swap_requests').update({ responded_by_id: null }).eq('responded_by_id', userId) },
    { name: 'documents.uploaded_by', run: () => supabase.from('documents').update({ uploaded_by_id: null }).eq('uploaded_by_id', userId) },
    { name: 'message_audit_trail.changed_by', run: () => supabase.from('message_audit_trail').update({ changed_by_id: null }).eq('changed_by_id', userId) },
    { name: 'custody_schedule', run: () => supabase.from('custody_schedule').delete().eq('parent_id', userId) },
    { name: 'profiles', run: () => supabase.from('profiles').delete().eq('user_id', userId) },
  ];

  steps.push(
    { name: 'message_reports', run: () => supabase.from('message_reports').delete().or(`reporter_id.eq.${userId},reported_user_id.eq.${userId}`) },
    { name: 'user_blocks', run: () => supabase.from('user_blocks').delete().or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`) },
  );

  for (const step of steps) {
    const { error } = await step.run();
    // PGRST205 / 42P01: ο πίνακας δεν υπάρχει, άρα δεν υπάρχει κάτι να διαγραφεί.
    const code = (error as { code?: string } | null)?.code;
    if (error && code !== 'PGRST205' && code !== '42P01') {
      throw new Error(`${step.name}: ${JSON.stringify(error)}`);
    }
  }
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = adminClient();
  const token = authHeader.substring(7);
  const { data: userData, error: authError } = await supabase.auth.getUser(token);

  if (authError || !userData.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = userData.user.id;

  try {
    await purgeUserData(supabase, userId);
  } catch (err) {
    console.error('Account data purge failed:', err);
    return NextResponse.json({ error: 'Failed to delete account data' }, { status: 500 });
  }

  const { error: scrubError } = await supabase.auth.admin.updateUserById(userId, {
    email: `deleted-${userId}@deleted.invalid`,
    password: crypto.randomUUID(),
    user_metadata: {},
  });

  if (scrubError) {
    console.error('Account scrub failed:', scrubError);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }

  const { error: deleteError } = await supabase.auth.admin.deleteUser(userId, true);

  if (deleteError) {
    console.error('Account soft delete failed:', deleteError);
    return NextResponse.json({ error: 'Failed to delete account' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

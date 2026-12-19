import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const adminClient = () =>
  createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

// Removes everything that is tied to this user's identity:
// - their own messages, expenses and receipts, unapproved swap and holiday requests, schedule proposals and payments (deleted)
// - references in rows they approved/responded to/uploaded (cleared)
// - their profile (name and role)
// The weekly schedule, approved swaps and approved holiday periods stay: they are the case calendar the other parent relies on.
// Then the auth account itself is scrubbed and soft-deleted.
// Οι φωτογραφίες και τα φωνητικά που έστειλε, από τον χώρο αρχείων.
async function removeChatFiles(supabase: ReturnType<typeof adminClient>, userId: string) {
  const { data: cases, error } = await supabase.from('cases').select('id, parent1_id, parent2_id').or(`parent1_id.eq.${userId},parent2_id.eq.${userId}`);
  if (error) return { error };

  const bucket = supabase.storage.from('chat-files');
  for (const { id, parent1_id, parent2_id } of cases ?? []) {
    // Η φωτογραφία του παιδιού μένει όσο υπάρχει ο άλλος γονέας· αλλιώς σβήνεται κι αυτή.
    const otherId = parent1_id === userId ? parent2_id : parent1_id;
    const other = otherId ? await supabase.from('profiles').select('user_id').eq('user_id', otherId).maybeSingle() : null;
    if (other?.error) return { error: other.error };
    if (!other?.data) {
      const gone = await bucket.remove([`${id}/child.jpg`]);
      if (gone.error && !/not found/i.test(gone.error.message)) return { error: gone.error };
    }

    const folder = `${id}/${userId}`;
    for (;;) {
      const list = await bucket.list(folder, { limit: 100 });
      // Αν ο χώρος δεν έχει δημιουργηθεί ακόμη, δεν υπάρχει κάτι να διαγραφεί.
      if (list.error) return { error: /not found/i.test(list.error.message) ? null : list.error };
      if (list.data.length === 0) break;
      const removed = await bucket.remove(list.data.map((f) => `${folder}/${f.name}`));
      if (removed.error) return { error: removed.error };
      if (removed.data.length === 0) return { error: new Error('files were not removed') };
    }
  }
  return { error: null };
}

async function purgeUserData(supabase: ReturnType<typeof adminClient>, userId: string) {
  const steps: Array<{ name: string; run: () => PromiseLike<{ error: unknown }> }> = [
    { name: 'chat_files', run: () => removeChatFiles(supabase, userId) },
    { name: 'messages', run: () => supabase.from('messages').delete().eq('sender_id', userId) },
    { name: 'journal_notes', run: () => supabase.from('journal_notes').delete().eq('author_id', userId) },
    { name: 'device_tokens', run: () => supabase.from('device_tokens').delete().eq('user_id', userId) },
    { name: 'settlements', run: () => supabase.from('settlements').delete().or(`from_id.eq.${userId},to_id.eq.${userId}`) },
    { name: 'custody_periods', run: () => supabase.from('custody_periods').delete().eq('proposed_by_id', userId).neq('status', 'approved') },
    { name: 'expenses', run: () => supabase.from('expenses').delete().eq('paid_by_id', userId) },
    { name: 'swap_requests', run: () => supabase.from('swap_requests').delete().eq('requested_by_id', userId).neq('status', 'approved') },
    { name: 'schedule_proposals', run: () => supabase.from('schedule_proposals').delete().eq('proposed_by_id', userId) },
    { name: 'payment_history', run: () => supabase.from('payment_history').delete().or(`from_parent_id.eq.${userId},to_parent_id.eq.${userId}`) },
    { name: 'expenses.approved_by', run: () => supabase.from('expenses').update({ approved_by_id: null }).eq('approved_by_id', userId) },
    { name: 'swap_requests.responded_by', run: () => supabase.from('swap_requests').update({ responded_by_id: null, response_notes: null }).eq('responded_by_id', userId) },
    { name: 'documents.uploaded_by', run: () => supabase.from('documents').update({ uploaded_by_id: null }).eq('uploaded_by_id', userId) },
    { name: 'message_audit_trail.changed_by', run: () => supabase.from('message_audit_trail').update({ changed_by_id: null }).eq('changed_by_id', userId) },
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

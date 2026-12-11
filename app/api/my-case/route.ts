import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Επιστρέφει την υπόθεση του συνδεδεμένου χρήστη (ή null αν δεν έχει καμία).
// Ο έλεγχος γίνεται στον server με το token του χρήστη.
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json({ error: 'Missing authorization header' }, { status: 401 });
  }

  const token = authHeader.substring(7);
  const { data: userData, error: authError } = await admin.auth.getUser(token);
  if (authError || !userData.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = userData.user.id;
  const { data, error } = await admin
    .from('cases')
    .select('id')
    .or(`parent1_id.eq.${userId},parent2_id.eq.${userId}`)
    .limit(1);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    caseId: data && data.length > 0 ? data[0].id : null,
  });
}

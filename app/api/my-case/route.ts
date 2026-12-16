import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Η υπόθεση του συνδεδεμένου χρήστη (ή null αν δεν έχει καμία), με το όνομα του
// παιδιού και τα στοιχεία του ίδιου για τη σελίδα «Λογαριασμός».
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
  const [cases, profile] = await Promise.all([
    admin.from('cases').select('id, child_name, child_dob').or(`parent1_id.eq.${userId},parent2_id.eq.${userId}`).limit(1),
    admin.from('profiles').select('full_name, role').eq('user_id', userId).maybeSingle(),
  ]);

  if (cases.error) {
    return NextResponse.json({ error: cases.error.message }, { status: 500 });
  }

  const found = cases.data?.[0];
  return NextResponse.json({
    caseId: found?.id ?? null,
    child: found ? { name: found.child_name ?? '', birthDate: found.child_dob ?? null } : null,
    account: {
      name: profile.data?.full_name ?? '',
      role: profile.data?.role ?? null,
      email: userData.user.email ?? '',
    },
  });
}

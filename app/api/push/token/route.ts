import { NextRequest, NextResponse } from 'next/server';
import { admin, getUserId } from '@/lib/serverCase';

// Η συσκευή που θα δέχεται τις ειδοποιήσεις του συνδεδεμένου χρήστη.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

async function read(request: NextRequest) {
  const userId = await getUserId(request);
  const body = await request.json().catch(() => null);
  const token: unknown = body?.token;
  return { userId, token: typeof token === 'string' && token.length > 0 && token.length <= 4096 ? token : null };
}

export async function POST(request: NextRequest) {
  const { userId, token } = await read(request);
  if (!userId) return fail('Unauthorized', 401);
  if (!token) return fail('Missing token', 400);

  // Αν στη συσκευή συνδεθεί άλλος λογαριασμός, η συσκευή περνά σε εκείνον.
  const { error } = await admin.from('device_tokens').upsert({ token, user_id: userId, updated_at: new Date().toISOString() });
  if (error) {
    console.error('Token save failed:', error);
    return fail('Failed to save token', 500);
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(request: NextRequest) {
  const { userId, token } = await read(request);
  if (!userId) return fail('Unauthorized', 401);
  if (!token) return fail('Missing token', 400);

  const { error } = await admin.from('device_tokens').delete().eq('token', token).eq('user_id', userId);
  if (error) return fail('Failed to remove token', 500);
  return NextResponse.json({ success: true });
}

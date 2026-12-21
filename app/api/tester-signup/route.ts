import { NextRequest, NextResponse } from 'next/server';
import { admin } from '@/lib/serverCase';

// Φόρμα της αρχικής: κάποιος αφήνει το email του για να τον προσκαλέσουμε στη δοκιμή.
// Ο πίνακας tester_signups δεν διαβάζεται από την εφαρμογή· γράφει μόνο ο server.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Απλός περιορισμός ανά διεύθυνση (στη μνήμη του server): αρκεί για να μη γεμίσει ο πίνακας από ένα script.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_HITS = 5;

function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_HITS;
}

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  if (tooMany(ip)) return fail('Πολλές προσπάθειες. Δοκιμάστε ξανά σε λίγα λεπτά.', 429);

  const body = await request.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

  // Το κρυφό πεδίο «website» το συμπληρώνουν μόνο τα αυτόματα προγράμματα: τα προσποιούμαστε επιτυχία.
  if (typeof body?.website === 'string' && body.website) return NextResponse.json({ success: true });

  if (body?.consent !== true) return fail('Χρειάζεται η συγκατάθεσή σας για να χρησιμοποιήσουμε το email σας.', 400);
  if (email.length < 6 || email.length > 254 || !EMAIL.test(email)) return fail('Το email δεν φαίνεται σωστό.', 400);

  const { error } = await admin.from('tester_signups').insert({ email });
  // 23505: το email υπάρχει ήδη. Η απάντηση είναι ίδια, ώστε να μη φαίνεται ποιος έχει γραφτεί.
  if (error && error.code !== '23505') {
    console.error('Tester signup failed:', error);
    return fail('Δεν καταχωρίστηκε. Δοκιμάστε ξανά αργότερα.', 500);
  }
  return NextResponse.json({ success: true });
}

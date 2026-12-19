import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';

// Δραστηριότητες του παιδιού. Μπορεί να τις προσθέτει, να τις αλλάζει και να τις σβήνει
// ο κάθε γονέας μόνος του, χωρίς έγκριση από τον άλλο.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

const MAX_PER_CASE = 80;
const COLUMNS = 'id, title, weekday, activity_date, start_time, note, reminder';
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value));

// Τα στοιχεία μιας δραστηριότητας από το σώμα του αιτήματος, ή το μήνυμα λάθους.
function readFields(body: Record<string, unknown> | null) {
  const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 60) : '';
  if (!title) return { error: 'Γράψτε τι δραστηριότητα είναι.' };

  const time = typeof body?.start_time === 'string' ? body.start_time.trim() : '';
  if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { error: 'Η ώρα δεν είναι σωστή.' };

  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 200) : '';

  const weekday = body?.weekday;
  const date = body?.activity_date;
  const weekly = typeof weekday === 'number' && Number.isInteger(weekday) && weekday >= 0 && weekday <= 6;
  if (weekly === isDate(date)) return { error: 'Διαλέξτε αν είναι για μία ημέρα ή κάθε εβδομάδα.' };

  return {
    fields: {
      title,
      start_time: time || null,
      note: note || null,
      weekday: weekly ? (weekday as number) : null,
      activity_date: weekly ? null : (date as string),
      reminder: body?.reminder === true,
    },
  };
}

// GET ?caseId=...
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const { data, error } = await admin.from('child_activities').select(COLUMNS).eq('case_id', caseId).order('created_at');
  if (error) {
    console.error('Activities load failed:', error);
    return fail('Αποτυχία φόρτωσης δραστηριοτήτων', 500);
  }
  return NextResponse.json({ activities: data });
}

// POST { caseId, title, start_time?, note?, reminder?, weekday | activity_date }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  const caseId = body?.caseId;
  if (typeof caseId !== 'string' || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const read = readFields(body);
  if (!read.fields) return fail(read.error!, 400);

  const { count } = await admin.from('child_activities').select('id', { count: 'exact', head: true }).eq('case_id', caseId);
  if ((count ?? 0) >= MAX_PER_CASE) return fail('Έχετε φτάσει το όριο δραστηριοτήτων. Σβήστε όσες δεν χρειάζονται πια.', 400);

  const { data, error } = await admin
    .from('child_activities')
    .insert({ case_id: caseId, created_by: userId, ...read.fields })
    .select(COLUMNS)
    .single();
  if (error) {
    console.error('Activity create failed:', error);
    return fail('Αποτυχία αποθήκευσης', 500);
  }
  return NextResponse.json({ activity: data }, { status: 201 });
}

// Η δραστηριότητα, αν ο χρήστης ανήκει στην υπόθεσή της.
async function ownActivity(id: unknown, userId: string) {
  if (typeof id !== 'string') return null;
  const { data } = await admin.from('child_activities').select('case_id').eq('id', id).maybeSingle();
  return data && (await getCaseParents(data.case_id, userId)) ? data : null;
}

// PUT { id, title, start_time?, note?, weekday | activity_date }
export async function PUT(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  if (!(await ownActivity(body?.id, userId))) return fail('Η δραστηριότητα δεν βρέθηκε.', 404);

  const read = readFields(body);
  if (!read.fields) return fail(read.error!, 400);

  const { data, error } = await admin.from('child_activities').update(read.fields).eq('id', body.id).select(COLUMNS).single();
  if (error) {
    console.error('Activity update failed:', error);
    return fail('Αποτυχία αποθήκευσης', 500);
  }
  return NextResponse.json({ activity: data });
}

// DELETE { id }
export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const body = await request.json().catch(() => null);
  if (!(await ownActivity(body?.id, userId))) return fail('Η δραστηριότητα δεν βρέθηκε.', 404);

  const { error } = await admin.from('child_activities').delete().eq('id', body.id);
  if (error) {
    console.error('Activity delete failed:', error);
    return fail('Η διαγραφή απέτυχε', 500);
  }
  return NextResponse.json({ success: true });
}

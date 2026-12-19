import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';
import { isJpeg, MAX_PHOTO_BYTES, PHOTO_BUCKET } from '@/lib/upload';

// Προσωπικές σημειώσεις. Κάθε αίτημα φιλτράρεται με τον συντάκτη:
// ο άλλος γονέας δεν τις βλέπει ποτέ.
const COLUMNS = 'id, note_date, content, photo_path, created_at, updated_at';
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

type Row = { id: string; note_date: string; content: string; photo_path: string | null; created_at: string; updated_at: string };
const publicNote = ({ photo_path, ...note }: Row) => ({ ...note, has_photo: !!photo_path });

async function ownNote(id: string, userId: string) {
  const { data } = await admin.from('journal_notes').select(`case_id, ${COLUMNS}`).eq('id', id).eq('author_id', userId).maybeSingle();
  return data;
}

// GET ?caseId= : οι σημειώσεις μου.  GET ?photo=id : προσωρινός σύνδεσμος της φωτογραφίας.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();

  const photo = request.nextUrl.searchParams.get('photo');
  if (photo) {
    const note = await ownNote(photo, userId);
    if (!note?.photo_path) return fail('Δεν υπάρχει φωτογραφία.', 404);
    const signed = await admin.storage.from(PHOTO_BUCKET).createSignedUrl(note.photo_path, 3600);
    if (signed.error) return fail('Δεν φορτώθηκε η φωτογραφία.', 500);
    return NextResponse.json({ url: signed.data.signedUrl });
  }

  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);
  const { data, error } = await admin
    .from('journal_notes')
    .select(COLUMNS)
    .eq('case_id', caseId)
    .eq('author_id', userId)
    .order('note_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) {
    console.error('Journal load failed:', error);
    return fail('Δεν φορτώθηκαν οι σημειώσεις.', 500);
  }
  return NextResponse.json({ notes: data.map(publicNote) });
}

// POST (FormData) { case_id | id, date, content, photo?, remove_photo? }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();
  const form = await request.formData().catch(() => null);
  if (!form) return fail('Μη έγκυρο αίτημα.', 400);

  const id = String(form.get('id') ?? '');
  const content = String(form.get('content') ?? '').trim().slice(0, 5000);
  const date = String(form.get('date') ?? '');
  const photo = form.get('photo');
  if (!content) return fail('Γράψτε τη σημείωση.', 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) || date > todayInAthens()) return fail('Η ημερομηνία δεν είναι έγκυρη.', 400);

  const existing = id ? await ownNote(id, userId) : null;
  if (id && !existing) return fail('Η σημείωση δεν βρέθηκε.', 404);
  const caseId = existing ? existing.case_id : String(form.get('case_id') ?? '');
  if (!(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  let uploaded: string | null = null;
  if (photo instanceof Blob && photo.size > 0) {
    if (photo.size > MAX_PHOTO_BYTES) return fail('Η φωτογραφία είναι πολύ μεγάλη.', 413);
    const bytes = new Uint8Array(await photo.arrayBuffer());
    if (!isJpeg(bytes)) return fail('Ανεβαίνουν μόνο φωτογραφίες.', 415);
    // Στον φάκελο του συντάκτη, ώστε να σβήνεται με τη διαγραφή του λογαριασμού.
    uploaded = `${caseId}/${userId}/note-${crypto.randomUUID()}.jpg`;
    const upload = await admin.storage.from(PHOTO_BUCKET).upload(uploaded, bytes, { contentType: 'image/jpeg' });
    if (upload.error) {
      console.error('Note photo upload failed:', upload.error);
      return fail('Η φωτογραφία δεν ανέβηκε. Δοκιμάστε ξανά.', 500);
    }
  }

  const previous = existing?.photo_path ?? null;
  const photo_path = uploaded ?? (form.get('remove_photo') === 'true' ? null : previous);
  const values = { note_date: date, content, photo_path };
  const result = existing
    ? await admin.from('journal_notes').update({ ...values, updated_at: new Date().toISOString() }).eq('id', id).eq('author_id', userId).select(COLUMNS).single()
    : await admin.from('journal_notes').insert({ ...values, case_id: caseId, author_id: userId }).select(COLUMNS).single();

  if (result.error) {
    console.error('Journal save failed:', result.error);
    if (uploaded) await admin.storage.from(PHOTO_BUCKET).remove([uploaded]);
    return fail('Η σημείωση δεν αποθηκεύτηκε.', 500);
  }
  if (previous && previous !== photo_path) await admin.storage.from(PHOTO_BUCKET).remove([previous]);
  return NextResponse.json({ note: publicNote(result.data as Row) }, { status: existing ? 200 : 201 });
}

// DELETE ?id=
export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();
  const id = request.nextUrl.searchParams.get('id') ?? '';
  const note = await ownNote(id, userId);
  if (!note) return fail('Η σημείωση δεν βρέθηκε.', 404);
  const { error } = await admin.from('journal_notes').delete().eq('id', id).eq('author_id', userId);
  if (error) return fail('Η διαγραφή απέτυχε.', 500);
  if (note.photo_path) await admin.storage.from(PHOTO_BUCKET).remove([note.photo_path]);
  return NextResponse.json({ success: true });
}

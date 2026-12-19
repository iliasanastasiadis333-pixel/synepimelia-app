import { NextRequest, NextResponse } from 'next/server';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { isJpeg, MAX_PHOTO_BYTES, PHOTO_BUCKET } from '@/lib/upload';

// Η φωτογραφία του παιδιού: μία ανά υπόθεση, σε ιδιωτικό χώρο. Τη βλέπουν και την
// αλλάζουν μόνο οι δύο γονείς.
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const signedOut = () => fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);
const path = (caseId: string) => `${caseId}/child.jpg`;

// GET ?caseId= : προσωρινός σύνδεσμος, ή null αν δεν υπάρχει φωτογραφία.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();
  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const signed = await admin.storage.from(PHOTO_BUCKET).createSignedUrl(path(caseId), 3600);
  return NextResponse.json({ url: signed.data?.signedUrl ?? null });
}

// POST (FormData) { case_id, file }
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();
  const form = await request.formData().catch(() => null);
  const caseId = form?.get('case_id');
  const file = form?.get('file');
  if (typeof caseId !== 'string' || !(file instanceof Blob) || file.size === 0) return fail('Δεν επιλέχθηκε φωτογραφία.', 400);
  if (file.size > MAX_PHOTO_BYTES) return fail('Η φωτογραφία είναι πολύ μεγάλη.', 413);
  if (!(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!isJpeg(bytes)) return fail('Ανεβαίνουν μόνο φωτογραφίες.', 415);
  const upload = await admin.storage.from(PHOTO_BUCKET).upload(path(caseId), bytes, { contentType: 'image/jpeg', upsert: true });
  if (upload.error) {
    console.error('Child photo upload failed:', upload.error);
    return fail('Η φωτογραφία δεν ανέβηκε. Δοκιμάστε ξανά.', 500);
  }
  return NextResponse.json({ success: true }, { status: 201 });
}

// DELETE ?caseId=
export async function DELETE(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return signedOut();
  const caseId = request.nextUrl.searchParams.get('caseId');
  if (!caseId || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);
  const { error } = await admin.storage.from(PHOTO_BUCKET).remove([path(caseId)]);
  if (error) return fail('Η διαγραφή απέτυχε.', 500);
  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin, getCaseParents, getUserId } from '@/lib/serverCase';
import { blockedReason } from '@/lib/serverChat';

// Φωτογραφίες και φωνητικά της συνομιλίας. Τα αρχεία μένουν σε ιδιωτικό χώρο·
// η εφαρμογή παίρνει μόνο προσωρινούς συνδέσμους.
const BUCKET = 'chat-files';
const MAX_BYTES = 4 * 1024 * 1024;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

const ascii = (bytes: Uint8Array, from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));

// Ο τύπος βρίσκεται από τα πρώτα bytes του αρχείου, όχι από ό,τι δηλώνει ο browser.
function detect(bytes: Uint8Array) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { kind: 'image', mime: 'image/jpeg', ext: 'jpg' };
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return { kind: 'audio', mime: 'audio/webm', ext: 'webm' };
  if (ascii(bytes, 4, 8) === 'ftyp') return { kind: 'audio', mime: 'audio/mp4', ext: 'm4a' };
  if (ascii(bytes, 0, 4) === 'OggS') return { kind: 'audio', mime: 'audio/ogg', ext: 'ogg' };
  return null;
}

export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

  const form = await request.formData().catch(() => null);
  const caseId = form?.get('case_id');
  const file = form?.get('file');
  if (typeof caseId !== 'string' || !(file instanceof Blob)) return fail('Δεν επιλέχθηκε αρχείο.', 400);
  if (file.size === 0 || file.size > MAX_BYTES) return fail('Το αρχείο είναι πολύ μεγάλο.', 413);

  try {
    const parents = await getCaseParents(caseId, userId);
    if (!parents) return fail('Δεν έχετε πρόσβαση σε αυτή τη συνομιλία.', 403);
    const blocked = await blockedReason(caseId, userId);
    if (blocked) return fail(blocked, 403);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detect(bytes);
    if (!type) return fail('Στέλνονται μόνο φωτογραφίες και φωνητικά.', 415);

    const seconds = Math.min(600, Math.max(0, Math.round(Number(form!.get('seconds')) || 0)));
    const content =
      type.kind === 'image'
        ? 'Φωτογραφία'
        : `Φωνητικό μήνυμα${seconds ? ` (${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')})` : ''}`;

    const path = `${caseId}/${userId}/${crypto.randomUUID()}.${type.ext}`;
    const upload = await admin.storage.from(BUCKET).upload(path, bytes, { contentType: type.mime });
    if (upload.error) {
      console.error('Attachment upload error:', upload.error);
      return fail('Το αρχείο δεν ανέβηκε. Δοκιμάστε ξανά.', 500);
    }

    const { error } = await admin
      .from('messages')
      .insert({ case_id: caseId, sender_id: userId, content, attachment_path: path, attachment_type: type.kind });
    if (error) {
      console.error('Attachment insert error:', error);
      await admin.storage.from(BUCKET).remove([path]);
      return fail('Το αρχείο δεν στάλθηκε. Δοκιμάστε ξανά.', 500);
    }

    notify(
      parents.find((p) => p.id !== userId)?.id,
      type.kind === 'image' ? 'Ο άλλος γονέας σας έστειλε φωτογραφία.' : 'Ο άλλος γονέας σας έστειλε φωνητικό μήνυμα.'
    );
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    console.error('Attachment error:', error);
    return fail('Το αρχείο δεν στάλθηκε. Δοκιμάστε ξανά.', 500);
  }
}

// Προσωρινοί σύνδεσμοι (1 ώρα) για τα συνημμένα των μηνυμάτων που ζητήθηκαν.
export async function GET(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);

  const caseId = request.nextUrl.searchParams.get('case_id');
  const ids = (request.nextUrl.searchParams.get('ids') ?? '').split(',').filter(Boolean).slice(0, 100);
  if (!caseId || ids.length === 0) return fail('Μη έγκυρο αίτημα.', 400);
  if (!(await getCaseParents(caseId, userId))) return fail('Δεν έχετε πρόσβαση σε αυτή τη συνομιλία.', 403);

  const { data, error } = await admin
    .from('messages')
    .select('id, attachment_path')
    .eq('case_id', caseId)
    .in('id', ids)
    .not('attachment_path', 'is', null);
  if (error) return fail('Δεν φορτώθηκαν τα συνημμένα.', 500);
  if (data.length === 0) return NextResponse.json({ urls: {} });

  const signed = await admin.storage.from(BUCKET).createSignedUrls(data.map((m) => m.attachment_path as string), 3600);
  if (signed.error) return fail('Δεν φορτώθηκαν τα συνημμένα.', 500);

  const urls: Record<string, string> = {};
  data.forEach((m, i) => {
    const url = signed.data[i]?.signedUrl;
    if (url) urls[m.id] = url;
  });
  return NextResponse.json({ urls });
}

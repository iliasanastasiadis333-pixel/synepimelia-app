import { createHmac, timingSafeEqual } from 'node:crypto';

// Προσωρινός σύνδεσμος για την αναφορά. Η αναφορά ανοίγει στον browser του κινητού,
// όπου δεν υπάρχει η σύνδεση της εφαρμογής, γι' αυτό ο σύνδεσμος υπογράφεται και
// λήγει σε λίγα λεπτά.
export const LINK_MINUTES = 10;

export interface ReportRequest {
  caseId: string;
  userId: string;
  from: string; // YYYY-MM-DD ή κενό = από την αρχή
  to: string;
  sections: string[];
}

const sign = (data: string) => createHmac('sha256', `report:${process.env.SUPABASE_SERVICE_ROLE_KEY!}`).update(data).digest('base64url');

export function createToken(request: ReportRequest) {
  const data = Buffer.from(JSON.stringify({ ...request, expires: Date.now() + LINK_MINUTES * 60000 })).toString('base64url');
  return `${data}.${sign(data)}`;
}

export function readToken(token: string): ReportRequest | null {
  const [data, signature] = token.split('.');
  if (!data || !signature) return null;
  const expected = Buffer.from(sign(data));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  const parsed = JSON.parse(Buffer.from(data, 'base64url').toString()) as ReportRequest & { expires: number };
  return parsed.expires > Date.now() ? parsed : null;
}

import { NextRequest, NextResponse } from 'next/server';
import { buildReport } from '@/lib/report';
import { createToken, readToken } from '@/lib/reportLink';
import { getCaseParents, getUserId } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';

const SECTIONS = ['messages', 'expenses', 'calendar', 'notes'];
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v));

// POST { caseId, from, to, sections } : προσωρινός σύνδεσμος της αναφοράς.
export async function POST(request: NextRequest) {
  const userId = await getUserId(request);
  if (!userId) return fail('Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.', 401);
  const body = await request.json().catch(() => null);
  const caseId = body?.caseId;
  if (typeof caseId !== 'string' || !(await getCaseParents(caseId, userId))) return fail('Forbidden', 403);

  const sections = Array.isArray(body.sections) ? SECTIONS.filter((s) => body.sections.includes(s)) : [];
  if (sections.length === 0) return fail('Διαλέξτε τι θα έχει η αναφορά.', 400);
  const from = isDate(body.from) ? body.from : '';
  const to = isDate(body.to) ? body.to : todayInAthens();
  if (from && from > to) return fail('Η αρχή του διαστήματος είναι μετά το τέλος.', 400);

  return NextResponse.json({ url: `/api/export?t=${createToken({ caseId, userId, from, to, sections })}` });
}

const page = (html: string, status = 200) =>
  new NextResponse(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });

const message = (text: string) =>
  `<!DOCTYPE html><html lang="el"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><body style="font:16px system-ui;padding:24px"><p>${text}</p></body></html>`;

// GET ?t= : η ίδια η αναφορά.
export async function GET(request: NextRequest) {
  const report = readToken(request.nextUrl.searchParams.get('t') ?? '');
  if (!report) return page(message('Ο σύνδεσμος έληξε. Κάντε ξανά εξαγωγή από την εφαρμογή.'), 403);
  const parents = await getCaseParents(report.caseId, report.userId);
  if (!parents) return page(message('Δεν έχετε πρόσβαση.'), 403);
  try {
    return page(await buildReport(report, parents));
  } catch (error) {
    console.error('Report failed:', error);
    return page(message('Η αναφορά δεν δημιουργήθηκε. Δοκιμάστε ξανά.'), 500);
  }
}

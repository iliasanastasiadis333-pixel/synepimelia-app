import { CATEGORY_LABELS } from '@/lib/categories';
import type { ReportRequest } from '@/lib/reportLink';
import { admin, type CaseParent } from '@/lib/serverCase';

// Η αναφορά ως σελίδα HTML έτοιμη για εκτύπωση ή αποθήκευση ως PDF.
// Όλο το κείμενο των χρηστών περνά από το esc().
const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const TZ = 'Europe/Athens';
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso));
const date = (key: string) => key.slice(0, 10).split('-').reverse().join('/');
const dateTime = (iso: string) =>
  new Intl.DateTimeFormat('el-GR', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(
    new Date(iso)
  );
const euro = (n: number) => n.toLocaleString('el-GR', { style: 'currency', currency: 'EUR' });

const EXPENSE_STATUS: Record<string, string> = { pending: 'Εκκρεμεί', approved: 'Εγκρίθηκε', rejected: 'Απορρίφθηκε' };
const PAYMENT_STATUS: Record<string, string> = { pending: 'Περιμένει', confirmed: 'Επιβεβαιώθηκε', rejected: 'Δεν επιβεβαιώθηκε' };
const REQUEST_STATUS: Record<string, string> = {
  pending: 'Εκκρεμεί',
  approved: 'Εγκρίθηκε',
  declined: 'Απορρίφθηκε',
  withdrawn: 'Ακυρώθηκε',
  cancelled: 'Ακυρώθηκε',
};

// Η βάση επιστρέφει έως 1000 γραμμές τη φορά.
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

const table = (head: string[], rows: string[][]) =>
  rows.length === 0
    ? '<p class="empty">Δεν υπάρχουν καταχωρίσεις σε αυτό το διάστημα.</p>'
    : `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;

export async function buildReport(request: ReportRequest, parents: CaseParent[]) {
  const { caseId, userId, from, to, sections } = request;
  const inRange = (key: string) => (!from || key >= from) && key <= to;

  const name = (id: string) => {
    const p = parents.find((x) => x.id === id);
    if (!p || !p.active) return 'Λογαριασμός που διαγράφηκε';
    return p.name || (p.role === 'mother' ? 'Μητέρα' : p.role === 'father' ? 'Πατέρας' : 'Γονέας');
  };

  const { data: found, error: caseError } = await admin.from('cases').select('child_name, child_dob').eq('id', caseId).maybeSingle();
  if (caseError) throw caseError;

  const parts: string[] = [];

  if (sections.includes('messages')) {
    const messages = await all<{ sender_id: string; content: string; created_at: string; read_at: string | null }>((a, b) =>
      admin.from('messages').select('sender_id, content, created_at, read_at').eq('case_id', caseId).order('created_at').range(a, b)
    );
    parts.push(
      `<h2>Μηνύματα</h2>${table(
        ['Στάλθηκε', 'Από', 'Μήνυμα', 'Διαβάστηκε'],
        messages
          .filter((m) => inRange(dayKey(m.created_at)))
          .map((m) => [dateTime(m.created_at), esc(name(m.sender_id)), `<span class="text">${esc(m.content)}</span>`, m.read_at ? dateTime(m.read_at) : '—'])
      )}<p class="note">Οι φωτογραφίες και τα φωνητικά αναφέρονται με το όνομά τους και δεν περιλαμβάνονται.</p>`
    );
  }

  if (sections.includes('expenses')) {
    const [expenses, payments] = await Promise.all([
      all<{ description: string; amount: number; category: string; paid_by_id: string; status: string; expense_date: string | null; other_share: number; created_at: string; approved_at: string | null }>(
        (a, b) =>
          admin
            .from('expenses')
            .select('description, amount, category, paid_by_id, status, expense_date, other_share, created_at, approved_at')
            .eq('case_id', caseId)
            .order('created_at')
            .range(a, b)
      ),
      all<{ from_id: string; to_id: string; amount: number; paid_on: string; status: string }>((a, b) =>
        admin.from('settlements').select('from_id, to_id, amount, paid_on, status').eq('case_id', caseId).order('paid_on').range(a, b)
      ),
    ]);
    const paidOn = (e: { expense_date: string | null; created_at: string }) => e.expense_date ?? dayKey(e.created_at);
    const listed = expenses.filter((e) => inRange(paidOn(e))).sort((a, b) => paidOn(a).localeCompare(paidOn(b)));

    // Υπόλοιπο από όλα τα εγκεκριμένα έξοδα και τις επιβεβαιωμένες πληρωμές έως σήμερα.
    let owedToMe = 0;
    for (const e of expenses) {
      if (e.status !== 'approved') continue;
      const share = (Number(e.amount) * e.other_share) / 100;
      owedToMe += e.paid_by_id === userId ? share : -share;
    }
    for (const p of payments) {
      if (p.status !== 'confirmed') continue;
      owedToMe += p.from_id === userId ? Number(p.amount) : -Number(p.amount);
    }
    owedToMe = Math.round(owedToMe * 100) / 100;
    const other = parents.find((p) => p.id !== userId);
    const balance =
      owedToMe === 0 || !other
        ? 'Δεν υπάρχει υπόλοιπο.'
        : `${euro(Math.abs(owedToMe))}, οφειλή από: ${esc(name(owedToMe > 0 ? other.id : userId))}, προς: ${esc(name(owedToMe > 0 ? userId : other.id))}.`;

    parts.push(
      `<h2>Έξοδα</h2>${table(
        ['Ημερομηνία', 'Περιγραφή', 'Κατηγορία', 'Πλήρωσε', 'Ποσό', 'Μερίδιο άλλου', 'Κατάσταση'],
        listed.map((e) => [
          date(paidOn(e)),
          esc(e.description),
          esc(CATEGORY_LABELS[e.category] ?? e.category),
          esc(name(e.paid_by_id)),
          euro(Number(e.amount)),
          `${e.other_share}%`,
          EXPENSE_STATUS[e.status] + (e.status === 'approved' && e.approved_at ? ` ${date(dayKey(e.approved_at))}` : ''),
        ])
      )}<h3>Πληρωμές μεταξύ των γονέων</h3>${table(
        ['Ημερομηνία', 'Από', 'Προς', 'Ποσό', 'Κατάσταση'],
        payments.filter((p) => inRange(p.paid_on)).map((p) => [date(p.paid_on), esc(name(p.from_id)), esc(name(p.to_id)), euro(Number(p.amount)), PAYMENT_STATUS[p.status]])
      )}<p class="total">Συνολικό υπόλοιπο σήμερα: ${balance}</p>`
    );
  }

  if (sections.includes('calendar')) {
    const [swaps, periods] = await Promise.all([
      all<{ requested_by_id: string; original_date: string; requested_date: string; status: string; created_at: string; responded_at: string | null }>((a, b) =>
        admin
          .from('swap_requests')
          .select('requested_by_id, original_date, requested_date, status, created_at, responded_at')
          .eq('case_id', caseId)
          .order('created_at')
          .range(a, b)
      ),
      all<{ title: string; start_date: string; end_date: string; parent_id: string; proposed_by_id: string; status: string; responded_at: string | null }>((a, b) =>
        admin
          .from('custody_periods')
          .select('title, start_date, end_date, parent_id, proposed_by_id, status, responded_at')
          .eq('case_id', caseId)
          .order('start_date')
          .range(a, b)
      ),
    ]);
    parts.push(
      `<h2>Ανταλλαγές ημερών</h2>${table(
        ['Ζητήθηκε', 'Από', 'Ημέρα', 'Με την ημέρα', 'Κατάσταση', 'Απαντήθηκε'],
        swaps
          .filter((s) => inRange(dayKey(s.created_at)) || inRange(s.original_date))
          .map((s) => [
            dateTime(s.created_at),
            esc(name(s.requested_by_id)),
            date(s.original_date),
            date(s.requested_date),
            REQUEST_STATUS[s.status] ?? esc(s.status),
            s.responded_at ? dateTime(s.responded_at) : '—',
          ])
      )}<h2>Γιορτές και διακοπές</h2>${table(
        ['Περίοδος', 'Τίτλος', 'Με ποιον', 'Ζήτησε', 'Κατάσταση', 'Απαντήθηκε'],
        periods
          .filter((p) => p.end_date >= (from || p.end_date) && p.start_date <= to)
          .map((p) => [
            `${date(p.start_date)} – ${date(p.end_date)}`,
            esc(p.title),
            esc(name(p.parent_id)),
            esc(name(p.proposed_by_id)),
            REQUEST_STATUS[p.status] ?? esc(p.status),
            p.responded_at ? dateTime(p.responded_at) : '—',
          ])
      )}`
    );
  }

  if (sections.includes('notes')) {
    // Μόνο οι σημειώσεις όποιου ζήτησε την αναφορά.
    const notes = await all<{ note_date: string; content: string; created_at: string; updated_at: string; photo_path: string | null }>((a, b) =>
      admin
        .from('journal_notes')
        .select('note_date, content, created_at, updated_at, photo_path')
        .eq('case_id', caseId)
        .eq('author_id', userId)
        .order('note_date')
        .range(a, b)
    );
    parts.push(
      `<h2>Προσωπικές σημειώσεις (${esc(name(userId))})</h2>${table(
        ['Ημέρα', 'Σημείωση', 'Γράφτηκε', 'Διορθώθηκε'],
        notes
          .filter((n) => inRange(n.note_date))
          .map((n) => [
            date(n.note_date),
            `<span class="text">${esc(n.content)}</span>${n.photo_path ? '<br><em>(με φωτογραφία)</em>' : ''}`,
            dateTime(n.created_at),
            n.updated_at !== n.created_at ? dateTime(n.updated_at) : '—',
          ])
      )}`
    );
  }

  const now = new Date().toISOString();
  return `<!DOCTYPE html>
<html lang="el">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Αναφορά συνεπιμέλειας ${date(dayKey(now))}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0 auto; max-width: 900px; padding: 20px 14px; font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #152238; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 17px; margin: 26px 0 8px; border-bottom: 2px solid #152238; padding-bottom: 4px; }
  h3 { font-size: 14px; margin: 14px 0 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { border: 1px solid #c9c4ba; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #f1eee7; }
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
  .text { white-space: pre-wrap; overflow-wrap: anywhere; }
  .empty, .note { color: #5c6472; font-size: 12px; }
  .total { font-weight: 700; }
  .wrap { overflow-x: auto; }
  button { width: 100%; padding: 14px; margin: 0 0 8px; border: 0; border-radius: 12px; background: #152238; color: #fff; font: 700 16px system-ui, sans-serif; }
  @page { size: A4; margin: 12mm; }
  @media print { .screen { display: none; } body { padding: 0; max-width: none; } .wrap { overflow: visible; } }
</style>
</head>
<body>
<div class="screen">
  <button onclick="window.print()">Αποθήκευση ως PDF ή εκτύπωση</button>
  <p class="note">Στο κινητό διαλέξτε «Αποθήκευση ως PDF». Αν το κουμπί δεν ανοίγει κάτι, πατήστε το μενού ⋮ και Κοινοποίηση → Εκτύπωση.</p>
</div>
<h1>Αναφορά συνεπιμέλειας</h1>
<p>Παιδί: <b>${esc(found?.child_name ?? '')}</b>${found?.child_dob ? ` (γεννήθηκε ${date(found.child_dob)})` : ''}<br>
Γονείς: ${parents.map((p) => esc(name(p.id))).join(' και ')}<br>
Διάστημα: ${from ? date(from) : 'από την αρχή'} έως ${date(to)}<br>
Δημιουργήθηκε: ${dateTime(now)} (ώρα Ελλάδας) από ${esc(name(userId))}</p>
<div class="wrap">${parts.join('\n')}</div>
<p class="note">Η αναφορά παράγεται από τα στοιχεία που υπάρχουν στην εφαρμογή «Συνεπιμέλεια» τη στιγμή της δημιουργίας της. Όσα έχουν διαγραφεί δεν εμφανίζονται.</p>
</body>
</html>`;
}

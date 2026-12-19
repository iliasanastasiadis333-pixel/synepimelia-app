import { NextRequest, NextResponse } from 'next/server';
import { notify } from '@/lib/notify';
import { admin } from '@/lib/serverCase';
import { todayInAthens } from '@/lib/serverDates';

// Τρέχει μία φορά την ημέρα από το Vercel (vercel.json) και θυμίζει και στους δύο γονείς
// τις δραστηριότητες της επόμενης ημέρας. Χωρίς CRON_SECRET δεν κάνει τίποτα.
// Το κείμενο δεν έχει τον τίτλο, γιατί φαίνεται στην κλειδωμένη οθόνη.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const tomorrow = new Date(Date.parse(`${todayInAthens()}T12:00:00Z`) + 86400000);
  const key = tomorrow.toISOString().slice(0, 10);
  const weekday = (tomorrow.getUTCDay() + 6) % 7; // 0 = Δευτέρα

  const { data, error } = await admin
    .from('child_activities')
    .select('case_id, start_time')
    .eq('reminder', true)
    .or(`activity_date.eq.${key},weekday.eq.${weekday}`)
    .order('start_time');
  if (error) {
    console.error('Reminders failed:', error);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }

  // Μία ειδοποίηση ανά υπόθεση, ακόμη κι αν έχει πολλές δραστηριότητες.
  const byCase = new Map<string, (string | null)[]>();
  for (const a of data) byCase.set(a.case_id, [...(byCase.get(a.case_id) ?? []), a.start_time]);
  if (byCase.size === 0) return NextResponse.json({ cases: 0 });

  const { data: cases, error: casesError } = await admin.from('cases').select('id, parent1_id, parent2_id').in('id', [...byCase.keys()]);
  if (casesError) return NextResponse.json({ error: 'failed' }, { status: 500 });

  for (const c of cases) {
    const times = byCase.get(c.id)!;
    const text =
      times.length > 1
        ? `Αύριο υπάρχουν ${times.length} δραστηριότητες του παιδιού.`
        : `Αύριο${times[0] ? ` στις ${times[0]}` : ''} υπάρχει δραστηριότητα του παιδιού.`;
    notify(c.parent1_id, text);
    notify(c.parent2_id, text);
  }
  return NextResponse.json({ cases: cases.length });
}

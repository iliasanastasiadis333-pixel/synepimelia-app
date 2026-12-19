import { authHeaders } from '@/lib/authHeaders';
import { dateKey } from '@/lib/custodyDays';

// Δραστηριότητα του παιδιού: κάθε εβδομάδα (weekday) ή για μία ημέρα (activity_date).
export interface Activity {
  id: string;
  title: string;
  weekday: number | null; // 0 = Δευτέρα ... 6 = Κυριακή
  activity_date: string | null; // YYYY-MM-DD
  start_time: string | null; // HH:MM
  note: string | null;
  reminder?: boolean; // ειδοποίηση την προηγούμενη μέρα
}

export type ActivityValues = Omit<Activity, 'id'>;

export const WEEKDAY_EVERY = ['κάθε Δευτέρα', 'κάθε Τρίτη', 'κάθε Τετάρτη', 'κάθε Πέμπτη', 'κάθε Παρασκευή', 'κάθε Σάββατο', 'κάθε Κυριακή'];

// 0 = Δευτέρα, όπως στο πρόγραμμα φύλαξης.
export const weekdayOf = (date: Date) => (date.getDay() + 6) % 7;

// Οι δραστηριότητες μιας ημέρας, με σειρά ώρας (όσες δεν έχουν ώρα, στο τέλος).
export function activitiesOn(list: Activity[], date: Date): Activity[] {
  const key = dateKey(date);
  const weekday = weekdayOf(date);
  return list
    .filter((a) => a.weekday === weekday || a.activity_date === key)
    .sort((a, b) => (a.start_time ?? '99:99').localeCompare(b.start_time ?? '99:99') || a.title.localeCompare(b.title, 'el'));
}

const inDays = (n: number) => dateKey(new Date(Date.now() + 86400000 * n));

export const DEMO_ACTIVITIES: Activity[] = [
  { id: 'demo-a1', title: 'Ποδόσφαιρο', weekday: 1, activity_date: null, start_time: '17:30', note: 'Φέρνει μπάλα και παπούτσια' },
  { id: 'demo-a2', title: 'Αγγλικά', weekday: 3, activity_date: null, start_time: '16:00', note: null },
  { id: 'demo-a3', title: 'Παιδίατρος', weekday: null, activity_date: inDays(3), start_time: '10:30', note: 'Να πάρουμε το βιβλιάριο υγείας', reminder: true },
];

export async function loadActivities(caseId: string, demo: boolean): Promise<Activity[]> {
  if (demo) return DEMO_ACTIVITIES;
  const response = await fetch(`/api/activities?caseId=${caseId}`, { headers: await authHeaders() });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data.activities;
}

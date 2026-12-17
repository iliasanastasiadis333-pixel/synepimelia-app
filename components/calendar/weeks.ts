// Το πρόγραμμα όπως το βλέπει ο γονέας: «αυτή την εβδομάδα» και «την επόμενη».
// Στη βάση οι θέσεις είναι σταθερές (βλ. CustodyDays), ανεξάρτητα από το πότε γράφτηκε.
import { alternates, weekBlock } from '@/lib/custody';

export const DAY_NAMES = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο', 'Κυριακή'];

export type Week = Record<number, string>;

export function toWeeks(days: Record<number, string>): [Week, Week] {
  const block = weekBlock(new Date());
  const alternating = alternates(days);
  const week = (b: number) => Object.fromEntries(DAY_NAMES.map((_, day) => [day, days[(alternating ? b * 7 : 0) + day]]));
  return [week(block), week(1 - block)];
}

export function fromWeeks([current, next]: [Week, Week], alternating: boolean): Record<number, string> {
  if (!alternating || DAY_NAMES.every((_, day) => current[day] === next[day])) return { ...current };
  const block = weekBlock(new Date());
  const days: Record<number, string> = {};
  DAY_NAMES.forEach((_, day) => {
    days[block * 7 + day] = current[day];
    days[(1 - block) * 7 + day] = next[day];
  });
  return days;
}

// «14/12 – 20/12», η τρέχουσα εβδομάδα (offset 0) ή η επόμενη (offset 1).
export function weekRange(offset: 0 | 1) {
  const today = new Date();
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) + offset * 7);
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
  const short = (d: Date) => `${d.getDate()}/${d.getMonth() + 1}`;
  return `${short(monday)} – ${short(sunday)}`;
}

export const weekTitle = (offset: 0 | 1) => `${offset === 0 ? 'Αυτή την εβδομάδα' : 'Την επόμενη εβδομάδα'} (${weekRange(offset)})`;

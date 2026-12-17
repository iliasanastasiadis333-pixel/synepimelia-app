// Ποιος έχει το παιδί κάθε ημέρα και ποια ανταλλαγή επιτρέπεται.
// Καθαροί υπολογισμοί: τους χρησιμοποιούν και οι οθόνες και ο server.

export interface Swap {
  requested_by_id: string;
  original_date: string;
  requested_date: string;
  responded_at?: string | null;
}

// Γιορτές ή διακοπές: για αυτές τις ημέρες ισχύει άλλος γονέας από το πρόγραμμα.
export interface Period {
  id: string;
  title: string;
  start_date: string;
  end_date: string;
  parent_id: string;
  responded_at?: string | null;
}

export interface CustodyDays {
  parents: { id: string }[];
  // 0 = Δευτέρα. Με 14 θέσεις το πρόγραμμα εναλλάσσεται: 0–6 η μία εβδομάδα, 7–13 η άλλη.
  schedule: Record<number, string>;
  swaps: Swap[];
  periods?: Period[];
}

// Τοπική ημερομηνία (το toISOString γυρίζει την προηγούμενη ημέρα στην Ελλάδα).
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Σε ποια από τις δύο εναλλασσόμενες εβδομάδες (0 ή 1) πέφτει η ημέρα, μετρώντας από τη Δευτέρα 1/1/2024.
export function weekBlock(date: Date) {
  const days = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(2024, 0, 1)) / 86400000;
  return Math.floor(days / 7) & 1;
}

export const alternates = (schedule: Record<number, string>) => Object.keys(schedule).some((key) => Number(key) >= 7);

// Η θέση του προγράμματος που ισχύει για την ημέρα.
export const scheduleSlot = (schedule: Record<number, string>, date: Date) =>
  (alternates(schedule) ? weekBlock(date) * 7 : 0) + ((date.getDay() + 6) % 7);

const byAgreement = (a: { responded_at?: string | null }, b: { responded_at?: string | null }) =>
  (a.responded_at ?? '').localeCompare(b.responded_at ?? '');

export const periodOn = ({ periods = [] }: CustodyDays, date: Date) => {
  const key = dateKey(date);
  return [...periods].sort(byAgreement).findLast((p) => p.start_date <= key && key <= p.end_date);
};

// Πρόγραμμα, με τις εγκεκριμένες περιόδους και ανταλλαγές από πάνω. Ό,τι συμφωνήθηκε τελευταίο υπερισχύει.
export function custodyParent({ schedule, swaps, parents, periods = [] }: CustodyDays, date: Date): string | undefined {
  const key = dateKey(date);
  let parent: string | undefined = schedule[scheduleSlot(schedule, date)];
  const changes = [
    ...periods.map((p) => ({ responded_at: p.responded_at, apply: () => p.start_date <= key && key <= p.end_date && (parent = p.parent_id) })),
    ...swaps.map((s) => ({
      responded_at: s.responded_at,
      apply: () => {
        if (s.original_date === key) parent = parents.find((p) => p.id !== s.requested_by_id)?.id ?? parent;
        else if (s.requested_date === key) parent = s.requested_by_id;
      },
    })),
  ].sort(byAgreement);
  for (const change of changes) change.apply();
  return parent;
}

// Ημέρα αλλαγής: το παιδί ήταν με τον άλλο γονέα την προηγούμενη ημέρα.
export function isHandover(custody: CustodyDays, date: Date) {
  const before = custodyParent(custody, new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
  const parent = custodyParent(custody, date);
  return !!parent && !!before && parent !== before;
}

// Σε μια ανταλλαγή δίνω δική μου ημέρα και παίρνω ημέρα του άλλου.
// Επιστρέφει γιατί δεν γίνεται, ή null αν γίνεται.
export function swapProblem(custody: CustodyDays, requesterId: string, originalDate: string, requestedDate: string) {
  if (Object.keys(custody.schedule).length === 0) return 'Ορίστε πρώτα το εβδομαδιαίο πρόγραμμα.';
  const on = (key: string) => custodyParent(custody, new Date(`${key}T00:00:00`));
  if (on(originalDate) !== requesterId) return 'Μπορείτε να δώσετε μόνο ημέρα που έχετε εσείς το παιδί.';
  if (on(requestedDate) === requesterId) return 'Την ημέρα που ζητάτε έχετε ήδη εσείς το παιδί.';
  return null;
}

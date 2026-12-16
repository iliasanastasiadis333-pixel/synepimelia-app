// Ποιος έχει το παιδί κάθε ημέρα και ποια ανταλλαγή επιτρέπεται.
// Καθαροί υπολογισμοί: τους χρησιμοποιούν και οι οθόνες και ο server.

export interface Swap {
  requested_by_id: string;
  original_date: string;
  requested_date: string;
}

export interface CustodyDays {
  parents: { id: string }[];
  schedule: Record<number, string>; // 0 = Δευτέρα
  swaps: Swap[];
}

// Τοπική ημερομηνία (το toISOString γυρίζει την προηγούμενη ημέρα στην Ελλάδα).
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Εβδομαδιαίο πρόγραμμα, με τις εγκεκριμένες ανταλλαγές από πάνω.
export function custodyParent({ schedule, swaps, parents }: CustodyDays, date: Date): string | undefined {
  const key = dateKey(date);
  let parent: string | undefined = schedule[(date.getDay() + 6) % 7];
  for (const swap of swaps) {
    if (swap.original_date === key) parent = parents.find((p) => p.id !== swap.requested_by_id)?.id ?? parent;
    else if (swap.requested_date === key) parent = swap.requested_by_id;
  }
  return parent;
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

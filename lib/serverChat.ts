import { admin } from '@/lib/serverCase';

// Αποκλεισμός: δεν στέλνει ούτε όποιος αποκλείστηκε ούτε όποιος αποκλείει.
// Επιστρέφει το μήνυμα προς τον χρήστη, ή null αν μπορεί να στείλει.
export async function blockedReason(caseId: string, userId: string): Promise<string | null> {
  const { data, error } = await admin
    .from('user_blocks')
    .select('blocker_id')
    .eq('case_id', caseId)
    .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);

  // PGRST205 / 42P01: ο πίνακας δεν έχει δημιουργηθεί ακόμη, άρα δεν υπάρχουν αποκλεισμοί.
  if (error && !['PGRST205', '42P01'].includes(error.code)) throw error;
  if (!data || data.length === 0) return null;

  return data.some((b) => b.blocker_id === userId)
    ? 'Έχετε αποκλείσει τον άλλο γονέα. Άρετε τον αποκλεισμό για να στείλετε μήνυμα.'
    : 'Δεν μπορείτε να στείλετε μήνυμα σε αυτή τη συνομιλία.';
}

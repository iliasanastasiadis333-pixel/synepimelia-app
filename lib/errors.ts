// Τα μηνύματα της βιβλιοθήκης σύνδεσης και των API είναι στα αγγλικά. Εδώ γίνονται ελληνικά.
const KNOWN: [RegExp, string][] = [
  [/invalid login credentials/i, 'Λάθος email ή κωδικός.'],
  [/email not confirmed/i, 'Δεν έχετε επιβεβαιώσει το email σας. Ανοίξτε τον σύνδεσμο που σας στείλαμε.'],
  [/already registered|already been registered/i, 'Υπάρχει ήδη λογαριασμός με αυτό το email.'],
  [/password should be at least/i, 'Ο κωδικός πρέπει να έχει τουλάχιστον 6 χαρακτήρες.'],
  [/should be different from the old password/i, 'Ο νέος κωδικός πρέπει να είναι διαφορετικός από τον παλιό.'],
  [/weak password|password is known to be weak|password should contain/i, 'Ο κωδικός είναι πολύ αδύναμος. Διαλέξτε έναν πιο δύσκολο.'],
  [/signups? (is |are )?(not allowed|disabled)/i, 'Οι νέες εγγραφές είναι προσωρινά κλειστές.'],
  [/link is invalid or has expired|token has expired|otp.*expired/i, 'Ο σύνδεσμος έληξε. Ζητήστε καινούριο.'],
  [/rate limit|too many requests|you can only request this/i, 'Έγιναν πολλές προσπάθειες. Περιμένετε λίγο και δοκιμάστε ξανά.'],
  [/email address.*not authorized|email_address_not_authorized|error sending .*email/i, 'Δεν μπορέσαμε να στείλουμε email σε αυτή τη διεύθυνση.'],
  [/invalid.*email|unable to validate email/i, 'Γράψτε ολόκληρη τη διεύθυνση email.'],
  [/provider is not enabled|unsupported provider/i, 'Αυτός ο τρόπος σύνδεσης δεν είναι διαθέσιμος.'],
  [/failed to fetch|network/i, 'Δεν υπάρχει σύνδεση στο διαδίκτυο. Δοκιμάστε ξανά.'],
  [/unauthorized|jwt|not authorized|forbidden/i, 'Η σύνδεσή σας έληξε. Συνδεθείτε ξανά.'],
];

export function greekError(error: unknown, fallback: string) {
  const message = typeof error === 'string' ? error : error instanceof Error ? error.message : '';
  if (/[Ͱ-Ͽ]/.test(message)) return message; // είναι ήδη στα ελληνικά
  if (message) console.error(message);
  return KNOWN.find(([pattern]) => pattern.test(message))?.[1] ?? fallback;
}

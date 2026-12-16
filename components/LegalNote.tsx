import Link from 'next/link';

const link = 'font-semibold text-ink underline underline-offset-4';

// Κάτω από την εγγραφή και τη σύνδεση (η σύνδεση με Google φτιάχνει και νέο λογαριασμό).
export function LegalNote() {
  return (
    <p className="text-center text-xs text-muted">
      Συνεχίζοντας αποδέχεστε τους{' '}
      <Link href="/terms" className={link}>
        Όρους Χρήσης
      </Link>{' '}
      και την{' '}
      <Link href="/privacy" className={link}>
        Πολιτική Απορρήτου
      </Link>
      .
    </p>
  );
}

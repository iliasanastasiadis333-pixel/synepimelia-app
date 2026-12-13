import Link from 'next/link';

export const metadata = {
  title: 'Διαγραφή λογαριασμού · Συνεπιμέλεια',
  description: 'Πώς μπορείτε να διαγράψετε τον λογαριασμό σας στην εφαρμογή Συνεπιμέλεια.',
};

export default function DeleteAccountPage() {
  return (
    <main className="min-h-screen bg-paper">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <Link href="/" className="text-brand-600 hover:text-brand-700 text-sm font-medium">
          ← Αρχική
        </Link>

        <h1 className="text-3xl sm:text-4xl font-bold text-stone-900 mt-6 mb-4">Διαγραφή λογαριασμού</h1>
        <p className="text-stone-700 mb-8">
          Μπορείτε να διαγράψετε τον λογαριασμό σας και τα προσωπικά σας στοιχεία ανά πάσα στιγμή.
        </p>

        <section className="space-y-4 text-stone-700 mb-8">
          <h2 className="text-xl font-semibold text-stone-900">Από την εφαρμογή ή το site</h2>
          <ol className="list-decimal list-inside space-y-2">
            <li>Συνδεθείτε στον λογαριασμό σας.</li>
            <li>Ανοίξτε το μενού της εφαρμογής και επιλέξτε «Λογαριασμός». Στο κάτω μέρος βρίσκεται η ενότητα «Διαγραφή λογαριασμού».</li>
            <li>Πληκτρολογήστε «ΔΙΑΓΡΑΦΗ» και πατήστε «Διαγραφή λογαριασμού».</li>
          </ol>
        </section>

        <section className="space-y-4 text-stone-700 mb-8">
          <h2 className="text-xl font-semibold text-stone-900">Αν δεν μπορείτε να συνδεθείτε</h2>
          <p>
            Στείλτε email στο <strong>iliasanastasiadis333@gmail.com</strong> από τη διεύθυνση που χρησιμοποιήσατε
            για τον λογαριασμό, με θέμα «Διαγραφή λογαριασμού». Θα επιβεβαιώσουμε το αίτημα και θα διαγράψουμε
            τον λογαριασμό σας.
          </p>
        </section>

        <section className="space-y-4 text-stone-700">
          <h2 className="text-xl font-semibold text-stone-900">Τι διαγράφεται</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Το email, ο κωδικός πρόσβασης και τα στοιχεία σύνδεσης του λογαριασμού. Ο λογαριασμός δεν μπορεί πλέον να χρησιμοποιηθεί για σύνδεση.</li>
            <li>Τα μηνύματα, τα έξοδα, τα αιτήματα ανταλλαγής, οι πληρωμές και το όνομά σας που έχετε καταχωρίσει.</li>
            <li>Ο άλλος γονέας δεν θα βλέπει πλέον αυτά τα δεδομένα. Τα προγράμματα φύλαξης που έχουν ήδη εγκριθεί παραμένουν ως ημερολόγιο της υπόθεσης.</li>
          </ul>
          <p className="mt-4">
            Για τα δικαιώματά σας σχετικά με τα δεδομένα ισχύει ό,τι αναφέρεται στην{' '}
            <Link href="/privacy" className="text-brand-600 hover:text-brand-700 font-medium">
              Πολιτική Απορρήτου
            </Link>.
          </p>
        </section>
      </div>
    </main>
  );
}

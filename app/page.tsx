import { BootScreen } from '@/components/BootScreen';
import { Bell, CalendarDays, Check, ChevronDown, FileDown, FolderHeart, KeyRound, Lock, MessageCircle, MessageCircleHeart, NotebookPen, Receipt, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Phone } from '@/components/PhoneMockup';
import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { Reveal } from '@/components/Reveal';
import { SiteAnalytics } from '@/components/SiteAnalytics';
import { SiteHeader } from '@/components/SiteHeader';
import { StickySignupBar } from '@/components/StickySignupBar';
import { TesterSignup } from '@/components/TesterSignup';
import { PHOTOS } from '@/lib/photos';

// Η σελίδα προώθησης: εξηγεί τι κάνει η εφαρμογή. Σύνδεση γίνεται μόνο μέσα στην εφαρμογή.
const features = [
  {
    Icon: CalendarDays,
    kicker: 'Ημερολόγιο',
    title: 'Το πρόγραμμα του παιδιού, σε ένα μέρος',
    text: 'Εκτός από το ποιος έχει το παιδί, το ημερολόγιο δείχνει και τον παιδίατρο, το σχολείο και τις δραστηριότητες, με ώρα και σημείωση.',
    points: ['Ποιος έχει το παιδί κάθε ημέρα', 'Δραστηριότητες, ραντεβού, γιορτές και διακοπές', 'Αίτημα ανταλλαγής ημέρας με έγκριση από τον άλλο γονέα'],
    screen: 'calendar' as const,
  },
  {
    Icon: Receipt,
    kicker: 'Έξοδα',
    title: 'Τα κοινά έξοδα, ξεκάθαρα',
    text: 'Καταχωρίζετε το έξοδο και ο άλλος γονέας το εγκρίνει.',
    points: ['Ποιος πλήρωσε και πόσα', 'Έξοδα ανά κατηγορία', 'Το υπόλοιπο υπολογίζεται μόνο του'],
    screen: 'expenses' as const,
  },
  {
    Icon: MessageCircle,
    kicker: 'Μηνύματα',
    title: 'Όλες οι συνεννοήσεις σε ένα μέρος',
    text: 'Γράφετε για το παιδί σε ένα κοινό νήμα, με ιστορικό που δεν χάνεται.',
    points: ['Ημερομηνία και ώρα σε κάθε μήνυμα', 'Φωτογραφίες και φωνητικά μηνύματα', 'Αναφορά ακατάλληλου μηνύματος', 'Αποκλεισμός, αν χρειαστεί'],
    screen: 'messages' as const,
  },
  {
    Icon: MessageCircleHeart,
    kicker: 'Ήρεμες συζητήσεις',
    title: 'Πριν στείλετε ένα έντονο μήνυμα, σας προτείνουμε πιο ήρεμη διατύπωση',
    text: 'Αν ένα μήνυμα ακούγεται επιθετικό, η εφαρμογή το εντοπίζει πριν σταλεί και προτείνει τρόπο να το πείτε πιο ήρεμα. Εσείς αποφασίζετε τι θα σταλεί.',
    points: ['Πρόταση αναδιατύπωσης με ένα πάτημα', 'Αν το στείλετε όπως είναι, σημειώνεται ο τόνος στο ιστορικό', 'Το κείμενο αναλύεται αυτόματα, δείτε την Πολιτική Απορρήτου'],
    screen: 'tone' as const,
  },
];

const extras = [
  { Icon: FolderHeart, title: 'Φάκελος παιδιού', text: 'Φωτογραφία, στοιχεία, υγεία και τηλέφωνα σε ένα μέρος.' },
  { Icon: FileDown, title: 'Αναφορά σε PDF', text: 'Για δικηγόρο ή δικαστήριο, με όσα επιλέξετε.' },
  { Icon: Bell, title: 'Ειδοποιήσεις', text: 'Για νέα μηνύματα, αιτήματα και υπενθυμίσεις.' },
  { Icon: NotebookPen, title: 'Προσωπικές σημειώσεις', text: 'Τις βλέπετε μόνο εσείς.' },
];

const steps = [
  ['Γράφεστε στη δοκιμή', 'Αφήνετε το email σας στη φόρμα και σας στέλνουμε πρόσκληση για το Google Play.'],
  ['Δημιουργείτε την υπόθεση', 'Με email ή με τον λογαριασμό Google σας.'],
  ['Προσκαλείτε τον άλλο γονέα', 'Με τον κωδικό της υπόθεσης, και βλέπετε και οι δύο το ίδιο πρόγραμμα.'],
];

const safety = [
  { Icon: Lock, title: 'Κρυπτογράφηση', text: 'Στη μεταφορά (TLS) και στην αποθήκευση των δεδομένων.' },
  { Icon: KeyRound, title: 'Πρόσβαση μόνο στην υπόθεσή σας', text: 'Κάθε γονέας βλέπει μόνο τα δεδομένα της δικής του υπόθεσης.' },
  { Icon: Trash2, title: 'Διαγραφή λογαριασμού', text: 'Διαγράφετε τον λογαριασμό σας μόνοι σας, μέσα από την εφαρμογή.' },
];

const faqs = [
  ['Πού χρησιμοποιώ την εφαρμογή;', 'Σε κινητό Android. Η σύνδεση γίνεται μέσα από την εφαρμογή, όχι από το site.'],
  ['Χρειάζεται να την έχουν και οι δύο γονείς;', 'Ναι. Το πρόγραμμα, τα έξοδα και τα μηνύματα είναι κοινά για τους δύο.'],
  ['Πώς δουλεύει ο έλεγχος τόνου;', 'Πριν σταλεί ένα μήνυμα, το κείμενό του αναλύεται αυτόματα. Αν ακούγεται έντονο, σας προτείνεται πιο ήρεμη διατύπωση και εσείς αποφασίζετε. Αν το στείλετε όπως είναι, ο τόνος σημειώνεται στο ιστορικό.'],
  ['Ποιος βλέπει τα δεδομένα μου;', 'Κάθε γονέας βλέπει μόνο τα δεδομένα της δικής του υπόθεσης. Οι λεπτομέρειες υπάρχουν στην Πολιτική Απορρήτου.'],
  ['Μπορώ να διαγράψω τον λογαριασμό μου;', 'Ναι, όποτε θέλετε, μέσα από την εφαρμογή.'],
];

const h2 = 'text-[28px] leading-9 font-bold text-balance sm:text-[40px] sm:leading-[1.15]';

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-paper text-ink">
      {/* Μέσα στην εφαρμογή αυτή η σελίδα δεν φαίνεται: καλύπτεται ώσπου να ανοίξει η αρχική. */}
      <BootScreen onlyInApp />
      <SiteAnalytics />
      <SiteHeader />
      <StickySignupBar />

      <section className="relative overflow-hidden bg-brand-950 text-white">
        {/* Στο κινητό η φωτογραφία πιάνει μόνο το πάνω μέρος, πίσω από τον τίτλο, και σβήνει πριν από το κινητό. */}
        <div className="absolute inset-x-0 top-0 h-[40rem] lg:h-full">
          <PhotoBackdrop src={PHOTOS.trust} position="object-[45%_center] lg:object-[60%_center]" eager drift />
          <div className="absolute inset-0 bg-gradient-to-b from-brand-950/65 via-brand-950/70 to-brand-950 lg:bg-gradient-to-r lg:from-brand-950 lg:via-brand-950/80 lg:to-brand-900/30" />
        </div>

        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 pt-24 pb-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-32 lg:pb-24">
          <div>
            <h1 className="text-[34px] leading-[1.1] font-bold text-balance sm:text-6xl">
              Αρμονική Συνεπιμέλεια για <span className="text-sage-300">Καλύτερη Οικογένεια</span>
            </h1>
            <p className="mt-4 max-w-lg text-base text-brand-100 sm:mt-6 sm:text-lg">
              Το πρόγραμμα, τα έξοδα και οι συζητήσεις για το παιδί, σε ένα κοινό μέρος για τους δύο γονείς.
            </p>
            <div className="mt-6 max-w-lg sm:mt-8">
              <TesterSignup id="dokimi" />
            </div>
          </div>

          <div className="flex justify-center [perspective:1400px]">
            <Phone screen="home" eager className="[transform:rotateY(-12deg)_rotateX(3deg)_rotateZ(1.5deg)]" />
          </div>
        </div>
      </section>

      <section id="leitourgies" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-5xl space-y-20 px-4 sm:px-6 lg:space-y-28">
          {features.map((f, i) => (
            <Reveal key={f.kicker} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-20">
              <div className={i % 2 ? 'lg:order-2' : ''}>
                <p className="flex items-center gap-2 text-sm font-semibold text-muted">
                  <f.Icon className="h-4 w-4" aria-hidden="true" />
                  {f.kicker}
                </p>
                <h2 className={`mt-3 ${h2}`}>{f.title}</h2>
                <p className="mt-4 max-w-md text-lg text-muted">{f.text}</p>
                <ul className="mt-6 max-w-md divide-y divide-line border-y border-line">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-center gap-3 py-3">
                      <Check className="h-4 w-4 flex-none text-ink" aria-hidden="true" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex justify-center rounded-2xl bg-sand py-8">
                <Phone screen={f.screen} className="h-fit" />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-brand-900 py-14 text-white sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className="text-2xl font-bold sm:text-3xl">Και ακόμα</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {extras.map(({ Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-white/10 p-5">
                <Icon className="h-6 w-6 text-sage-300" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-bold">{title}</h3>
                <p className="mt-1 text-sm text-brand-100">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="pos" className="scroll-mt-16 border-y border-line bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className={h2}>Πώς ξεκινάτε</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="border-t-2 border-ink pt-4">
                <span className="text-sm font-semibold text-muted tabular-nums">Βήμα {i + 1}</span>
                <h3 className="mt-1 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-muted">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="dedomena" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <h2 className={h2}>Μιλάμε για το παιδί σας</h2>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Γι’ αυτό λέμε καθαρά τι γίνεται με όσα γράφετε. Δείτε την{' '}
            <Link href="/privacy" className="font-semibold whitespace-nowrap text-ink underline underline-offset-4">
              Πολιτική Απορρήτου
            </Link>
            .
          </p>
          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {safety.map(({ Icon, title, text }) => (
              <div key={title} className="border-t border-line pt-5">
                <Icon className="h-6 w-6" aria-hidden="true" />
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="erotiseis" className="scroll-mt-16 pb-16 sm:pb-24">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
          <h2 className={h2}>Συχνές ερωτήσεις</h2>
          <div className="divide-y divide-line border-y border-line">
            {faqs.map(([q, a]) => (
              <details key={q} className="group py-4">
                <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-5 w-5 flex-none text-muted transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-brand-900 px-4 py-16 text-white sm:px-6 sm:py-20">
        <div className="mx-auto flex max-w-5xl flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className={h2}>Περισσότερη ηρεμία για το παιδί σας</h2>
            <p className="mt-3 max-w-lg text-lg text-brand-100">Δοκιμάστε τη Συνεπιμέλεια πρώτοι και βάλτε το πρόγραμμα σε κοινή θέα.</p>
          </div>
          <div className="w-full max-w-md">
            <TesterSignup />
          </div>
        </div>
      </section>

      <footer className="bg-brand-950 py-10 text-brand-200">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo light />
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/terms" className="hover:text-white">
              Όροι Χρήσης
            </Link>
            <Link href="/privacy" className="hover:text-white">
              Πολιτική Απορρήτου
            </Link>
            <Link href="/delete-account" className="hover:text-white">
              Διαγραφή λογαριασμού
            </Link>
          </nav>
          <p className="text-sm">&copy; 2026 Συνεπιμέλεια</p>
        </div>
      </footer>
    </main>
  );
}

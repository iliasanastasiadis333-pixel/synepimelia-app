import { CalendarDays, Check, ChevronDown, KeyRound, Lock, MessageCircle, Receipt, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/Logo';
import { Phone } from '@/components/PhoneMockup';
import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { PlayButton } from '@/components/PlayButton';
import { Reveal } from '@/components/Reveal';
import { SiteHeader } from '@/components/SiteHeader';
import { PHOTOS } from '@/lib/photos';

// Η σελίδα προώθησης: εξηγεί τι κάνει η εφαρμογή. Σύνδεση γίνεται μόνο μέσα στην εφαρμογή.
const features = [
  {
    Icon: CalendarDays,
    kicker: 'Ημερολόγιο',
    title: 'Ξέρετε πάντα ποιος έχει το παιδί',
    text: 'Ορίζετε μία φορά το εβδομαδιαίο πρόγραμμα. Κάθε γονέας έχει το δικό του χρώμα.',
    points: ['Όλος ο μήνας με μια ματιά', 'Αίτημα ανταλλαγής ημέρας', 'Αποδοχή ή απόρριψη με ένα πάτημα'],
    screen: 'calendar' as const,
    background: 'bg-brand-800',
  },
  {
    Icon: Receipt,
    kicker: 'Έξοδα',
    title: 'Τα κοινά έξοδα, ξεκάθαρα',
    text: 'Καταχωρίζετε το έξοδο και ο άλλος γονέας το εγκρίνει.',
    points: ['Ποιος πλήρωσε και πόσα', 'Έξοδα ανά κατηγορία', 'Το υπόλοιπο υπολογίζεται μόνο του'],
    screen: 'expenses' as const,
    background: 'bg-sage-200',
  },
  {
    Icon: MessageCircle,
    kicker: 'Μηνύματα',
    title: 'Όλες οι συνεννοήσεις σε ένα μέρος',
    text: 'Γράφετε για το παιδί σε ένα κοινό νήμα, με ιστορικό που δεν χάνεται.',
    points: ['Ημερομηνία και ώρα σε κάθε μήνυμα', 'Αναφορά ακατάλληλου μηνύματος', 'Αποκλεισμός, αν χρειαστεί'],
    screen: 'messages' as const,
    background: 'bg-sand',
  },
];

const steps = [
  ['Κατεβάζετε την εφαρμογή', 'Από το Google Play, στο κινητό σας.'],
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
  ['Ποιος βλέπει τα δεδομένα μου;', 'Κάθε γονέας βλέπει μόνο τα δεδομένα της δικής του υπόθεσης. Οι λεπτομέρειες υπάρχουν στην Πολιτική Απορρήτου.'],
  ['Μπορώ να διαγράψω τον λογαριασμό μου;', 'Ναι, όποτε θέλετε, μέσα από την εφαρμογή.'],
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-x-clip bg-paper text-ink">
      <SiteHeader />

      <section className="relative overflow-hidden bg-brand-950 text-white">
        <PhotoBackdrop src={PHOTOS.trust} position="object-[60%_center]" eager drift />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950 via-brand-950/85 to-brand-900/45" />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pt-28 pb-16 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:pt-32 lg:pb-24">
          <div>
            <h1 className="text-[2.5rem] leading-[1.08] font-extrabold sm:text-6xl">
              Αρμονική Συνεπιμέλεια για <span className="text-sage-300">Καλύτερη Οικογένεια</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-brand-100 sm:text-xl">
              Μια εφαρμογή για δύο γονείς που μεγαλώνουν μαζί ένα παιδί από δύο σπίτια: πρόγραμμα φύλαξης, ανταλλαγές
              ημερών, κοινά έξοδα και μηνύματα.
            </p>
            <div className="mt-8">
              <PlayButton light />
            </div>
          </div>

          <div className="flex justify-center [perspective:1400px]">
            <Phone screen="home" eager className="[transform:rotateY(-14deg)_rotateX(4deg)_rotateZ(2deg)]" />
          </div>
        </div>
      </section>

      <section id="leitourgies" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-20 px-4 sm:px-6 lg:space-y-28">
          {features.map((f, i) => (
            <Reveal key={f.kicker} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div className={`flex h-[30rem] justify-center overflow-hidden rounded-[2.5rem] pt-10 ${f.background} ${i % 2 ? 'lg:order-2' : ''}`}>
                <Phone screen={f.screen} className="h-fit" />
              </div>
              <div>
                <p className="flex items-center gap-2 text-sm font-extrabold text-sage-700">
                  <f.Icon className="h-5 w-5" aria-hidden="true" />
                  {f.kicker}
                </p>
                <h2 className="mt-3 text-3xl font-extrabold text-balance sm:text-[2.6rem] sm:leading-[1.12]">{f.title}</h2>
                <p className="mt-4 max-w-md text-lg text-stone-600">{f.text}</p>
                <ul className="mt-6 space-y-3">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-center gap-3 font-semibold">
                      <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-sage-600">
                        <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} aria-hidden="true" />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section id="pos" className="scroll-mt-16 bg-sand py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold sm:text-5xl">Πώς ξεκινάτε</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {steps.map(([title, text], i) => (
              <li key={title} className="rounded-3xl bg-white p-7">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-800 text-lg font-extrabold text-white">{i + 1}</span>
                <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
                <p className="mt-2 text-stone-600">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="dedomena" className="scroll-mt-16 py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <h2 className="text-3xl font-extrabold text-balance sm:text-5xl">Μιλάμε για το παιδί σας</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-stone-600">
            Γι’ αυτό λέμε καθαρά τι γίνεται με όσα γράφετε. Δείτε την{' '}
            <Link href="/privacy" className="font-bold whitespace-nowrap text-brand-700 underline underline-offset-4">
              Πολιτική Απορρήτου
            </Link>
            .
          </p>
          <div className="mt-12 grid gap-5 text-left md:grid-cols-3">
            {safety.map(({ Icon, title, text }) => (
              <div key={title} className="rounded-3xl bg-white p-7 shadow-[0_25px_45px_-32px_rgb(21_34_56/0.45)]">
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-100 text-sage-800">
                  <Icon className="h-7 w-7" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
                <p className="mt-2 text-stone-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="erotiseis" className="scroll-mt-16 pb-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold sm:text-5xl">Συχνές ερωτήσεις</h2>
          <div className="mt-10 space-y-3">
            {faqs.map(([q, a]) => (
              <details key={q} className="group rounded-2xl bg-white px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-5 w-5 flex-none text-sage-600 transition group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-stone-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6">
        <div className="mx-auto max-w-6xl rounded-[2.5rem] bg-brand-800 px-6 py-16 text-center text-white sm:py-20">
          <h2 className="text-3xl font-extrabold text-balance sm:text-5xl">Περισσότερη ηρεμία για το παιδί σας</h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-brand-100">Κατεβάστε τη Συνεπιμέλεια και βάλτε το πρόγραμμα σε κοινή θέα.</p>
          <div className="mt-8 flex justify-center">
            <PlayButton light />
          </div>
        </div>
      </section>

      <footer className="bg-brand-950 py-10 text-brand-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <Logo light />
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href="/terms" className="hover:text-white">Όροι Χρήσης</Link>
            <Link href="/privacy" className="hover:text-white">Πολιτική Απορρήτου</Link>
            <Link href="/delete-account" className="hover:text-white">Διαγραφή λογαριασμού</Link>
          </nav>
          <p className="text-sm">&copy; 2026 Συνεπιμέλεια</p>
        </div>
      </footer>
    </main>
  );
}

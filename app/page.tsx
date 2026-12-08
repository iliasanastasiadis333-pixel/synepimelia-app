'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Globe,
  KeyRound,
  Lock,
  MessageCircleHeart,
  MousePointerClick,
  Receipt,
  Trash2,
} from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Parallax } from '@/components/Parallax';
import { Phone } from '@/components/PhoneMockup';
import { PhotoBackdrop } from '@/components/PhotoBackdrop';
import { Reveal } from '@/components/Reveal';
import { SiteHeader } from '@/components/SiteHeader';
import { PHOTOS } from '@/lib/photos';

const highlights = [
  { Icon: MousePointerClick, title: 'Demo χωρίς εγγραφή', text: 'Ανοίγει με ένα πάτημα', color: 'bg-coral-100 text-coral-700' },
  { Icon: Globe, title: 'Στα ελληνικά', text: 'Για γονείς στην Ελλάδα', color: 'bg-brand-100 text-brand-700' },
  { Icon: MessageCircleHeart, title: 'Πιο ήρεμα μηνύματα', text: 'Έλεγχος τόνου πριν σταλούν', color: 'bg-mint/25 text-emerald-800' },
  { Icon: Lock, title: 'Ιδιωτικά', text: 'Μόνο η δική σας υπόθεση', color: 'bg-amber-100 text-amber-800' },
];

const features = [
  {
    Icon: CalendarDays,
    kicker: 'Ημερολόγιο',
    title: 'Ξέρετε πάντα ποιος έχει το παιδί',
    text: 'Ένα κοινό πρόγραμμα με διαφορετικό χρώμα για κάθε γονέα.',
    points: ['Όλος ο μήνας με μια ματιά', 'Αίτημα ανταλλαγής ημέρας', 'Αποδοχή ή απόρριψη με ένα πάτημα'],
    screen: 'calendar' as const,
    photo: PHOTOS.auth,
    position: 'object-[62%_center]',
    veil: 'bg-gradient-to-tr from-brand-900/90 via-brand-700/55 to-brand-500/20',
    accent: 'text-brand-600',
    dot: 'bg-brand-600',
    tilt: '[transform:rotateY(-22deg)_rotateX(6deg)_rotateZ(3deg)]',
  },
  {
    Icon: Receipt,
    kicker: 'Έξοδα',
    title: 'Τα κοινά έξοδα χωρίς καβγάδες',
    text: 'Καταχωρίζετε το έξοδο και ο άλλος γονέας το εγκρίνει.',
    points: ['Ποιος πλήρωσε και πόσα', 'Έγκριση ή αναμονή σε κάθε έξοδο', 'Το υπόλοιπο υπολογίζεται μόνο του'],
    screen: 'expenses' as const,
    photo: PHOTOS.trust,
    position: 'object-[35%_center]',
    veil: 'bg-gradient-to-tr from-coral-700/85 via-coral-500/45 to-amber-300/20',
    accent: 'text-coral-600',
    dot: 'bg-coral-500',
    tilt: '[transform:rotateY(22deg)_rotateX(6deg)_rotateZ(-3deg)]',
  },
  {
    Icon: MessageCircleHeart,
    kicker: 'Μηνύματα',
    title: 'Λέτε αυτό που θέλετε, χωρίς ένταση',
    text: 'Πριν σταλεί ένα μήνυμα, η τεχνητή νοημοσύνη ελέγχει τον τόνο του.',
    points: ['Πρόταση για πιο ήρεμη διατύπωση', 'Εσείς αποφασίζετε τι θα σταλεί', 'Όλα τα μηνύματα σε ένα μέρος'],
    screen: 'messages' as const,
    photo: PHOTOS.cta,
    position: 'object-[40%_30%]',
    veil: 'bg-gradient-to-tr from-brand-950/90 via-brand-800/50 to-mint/15',
    accent: 'text-emerald-700',
    dot: 'bg-emerald-600',
    tilt: '[transform:rotateY(-22deg)_rotateX(6deg)_rotateZ(3deg)]',
  },
];

const faqs = [
  {
    q: 'Πρέπει να γραφτώ για να το δω;',
    a: 'Όχι. Το demo ανοίγει χωρίς εγγραφή και έχει έτοιμα παραδείγματα.',
  },
  {
    q: 'Πώς λειτουργεί ο έλεγχος τόνου;',
    a: 'Πριν σταλεί ένα μήνυμα, ελέγχεται με τεχνητή νοημοσύνη. Αν είναι έντονο, βλέπετε μια πιο ήρεμη διατύπωση και αποφασίζετε εσείς αν θα τη χρησιμοποιήσετε.',
  },
  {
    q: 'Ποιος βλέπει τα δεδομένα μου;',
    a: 'Κάθε γονέας βλέπει μόνο τα δεδομένα της δικής του υπόθεσης. Οι λεπτομέρειες υπάρχουν στην Πολιτική Απορρήτου.',
  },
  {
    q: 'Μπορώ να διαγράψω τον λογαριασμό μου;',
    a: 'Ναι, όποτε θέλετε, μέσα από την εφαρμογή.',
  },
];

export default function LandingPage() {
  const router = useRouter();

  const handleDemoClick = () => {
    const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';
    const DEMO_CASE_ID = '00000000-0000-0000-0000-000000000099';

    localStorage.setItem('demo_mode', 'true');
    localStorage.setItem('demo_user_id', DEMO_USER_ID);
    localStorage.setItem('demo_case_id', DEMO_CASE_ID);
    router.push('/dashboard');
  };

  const demoButton = (label: string) => (
    <button
      onClick={handleDemoClick}
      className="group inline-flex items-center justify-center gap-2 rounded-full bg-coral-500 px-8 py-4 text-lg font-bold text-white shadow-[0_18px_35px_-12px_rgb(248_96_75/0.75)] transition hover:-translate-y-0.5 hover:bg-coral-600"
    >
      {label}
      <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" aria-hidden="true" />
    </button>
  );

  return (
    <main className="min-h-screen overflow-x-clip bg-paper text-ink">
      <SiteHeader />

      {/* Πρώτη οθόνη: η φωτογραφία πίσω από τα γράμματα */}
      <section className="relative flex min-h-[max(38rem,92svh)] items-end overflow-hidden bg-brand-950 text-white lg:items-center">
        <div className="absolute inset-0 lg:left-[14%]">
          <PhotoBackdrop src={PHOTOS.hero} position="object-[50%_30%]" eager drift />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950 via-brand-950/60 to-brand-950/10 lg:bg-gradient-to-r lg:from-brand-950 lg:from-[14%] lg:via-brand-950/60 lg:via-[45%] lg:to-brand-950/5" />
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-brand-950/80 to-transparent" />

        <div className="relative mx-auto w-full max-w-6xl px-4 pt-28 pb-24 sm:px-6 lg:pb-28">
          <div className="max-w-xl">
            <h1 className="text-[2.6rem] leading-[1.06] font-extrabold sm:text-6xl lg:text-[4rem]">
              Αρμονική Συνεπιμέλεια για{' '}
              <span className="bg-gradient-to-r from-coral-300 via-coral-400 to-amber-300 bg-clip-text text-transparent">
                Καλύτερη Οικογένεια
              </span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-brand-100 sm:text-xl">
              Ημερολόγιο φύλαξης, ανταλλαγές, κοινά έξοδα και ήρεμη επικοινωνία. Όλα σε μία εφαρμογή για τους δύο
              γονείς.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              {demoButton('Δοκιμάστε το demo')}
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-full border-2 border-white/40 px-8 py-4 text-lg font-bold backdrop-blur-sm transition hover:border-white hover:bg-white/10"
              >
                Δημιουργία λογαριασμού
              </Link>
            </div>
          </div>
        </div>

        {/* Κινητό με βάθος, μόνο όπου υπάρχει χώρος δίπλα στα πρόσωπα της φωτογραφίας */}
        <div className="absolute top-1/2 right-[max(1.5rem,calc(50%-42rem))] hidden -translate-y-[38%] [perspective:1400px] xl:block">
          <div className="animate-float">
            <Phone screen="calendar" className="[transform:rotateY(-24deg)_rotateX(6deg)_rotateZ(4deg)]" />
          </div>
        </div>
      </section>

      {/* Τι κερδίζετε */}
      <div className="relative z-10 mx-auto -mt-12 max-w-6xl px-4 sm:px-6">
        <ul className="grid gap-x-6 gap-y-5 rounded-3xl bg-white p-6 shadow-[0_30px_60px_-30px_rgb(14_20_54/0.4)] sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map(({ Icon, title, text, color }) => (
            <li key={title} className="flex items-center gap-3">
              <span className={`flex h-12 w-12 flex-none items-center justify-center rounded-2xl ${color}`}>
                <Icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-extrabold">{title}</span>
                <span className="block text-sm text-stone-500">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Η εφαρμογή: τρία κινητά με βάθος */}
      <section className="pt-20 pb-6 sm:pt-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-b from-brand-900 to-brand-950 px-4 pt-14 pb-8 text-center text-white">
            <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-brand-500/40 blur-3xl" />
            <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-coral-500/35 blur-3xl" />

            <Reveal className="relative">
              <h2 className="mx-auto max-w-2xl text-3xl font-extrabold text-balance sm:text-5xl">
                Όλη η οργάνωση του παιδιού στην τσέπη σας
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-lg text-brand-200">
                Ημερολόγιο, έξοδα και μηνύματα, από το κινητό ή τον υπολογιστή.
              </p>
            </Reveal>

            <Parallax className="relative mt-8 h-[330px] [perspective:1600px] sm:h-[540px] lg:h-[600px]">
              <div className="absolute top-0 left-1/2 h-[590px] w-0 origin-top scale-[0.5] sm:scale-[0.88] lg:scale-100">
                <div className="stage-3d relative h-full w-0">
                  <div className="absolute top-14 -left-[342px] [transform:rotateY(30deg)_translateZ(-60px)]">
                    <Phone screen="expenses" />
                  </div>
                  <div className="absolute top-14 left-[78px] [transform:rotateY(-30deg)_translateZ(-60px)]">
                    <Phone screen="messages" />
                  </div>
                  <div className="absolute top-4 -left-[132px] [transform:translateZ(70px)]">
                    <Phone screen="calendar" />
                  </div>
                </div>
              </div>
            </Parallax>
            <p className="relative text-xs text-brand-300">Ενδεικτικές οθόνες με παραδείγματα.</p>
          </div>
        </div>
      </section>

      {/* Λειτουργίες: φωτογραφία πίσω, κινητό μπροστά */}
      <section id="leitourgies" className="scroll-mt-16 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl space-y-20 px-4 sm:px-6 lg:space-y-28">
          {features.map((f, i) => (
            <Reveal key={f.kicker} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
              <div
                className={`relative h-[27rem] overflow-hidden rounded-[2.5rem] sm:h-[31rem] ${i % 2 ? 'lg:order-2' : ''}`}
              >
                <PhotoBackdrop
                  src={f.photo}
                  position={f.position}
                  veil={f.veil}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                />
                <div className="absolute inset-x-0 top-10 flex justify-center [perspective:1400px]">
                  <div className="origin-top scale-[0.92] sm:scale-100">
                    <Phone screen={f.screen} className={f.tilt} />
                  </div>
                </div>
              </div>

              <div>
                <p className={`flex items-center gap-2 text-sm font-extrabold ${f.accent}`}>
                  <f.Icon className="h-5 w-5" aria-hidden="true" />
                  {f.kicker}
                </p>
                <h2 className="mt-3 text-3xl font-extrabold text-balance sm:text-[2.6rem] sm:leading-[1.12]">
                  {f.title}
                </h2>
                <p className="mt-4 max-w-md text-lg text-stone-600">{f.text}</p>
                <ul className="mt-6 space-y-3">
                  {f.points.map((p) => (
                    <li key={p} className="flex items-center gap-3 font-semibold">
                      <span className={`flex h-6 w-6 flex-none items-center justify-center rounded-full ${f.dot}`}>
                        <Check className="h-3.5 w-3.5 text-white" strokeWidth={3.5} aria-hidden="true" />
                      </span>
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}

          <Reveal className="rounded-3xl border-2 border-dashed border-brand-200 bg-sand/50 p-7 text-center">
            <p className="text-sm font-extrabold text-coral-600">Σε ετοιμασία</p>
            <h3 className="mt-1 text-xl font-extrabold">Φάκελος παιδιού και αναφορά ιστορικού</h3>
            <p className="mx-auto mt-2 max-w-2xl text-stone-600">
              ΑΜΚΑ, εμβόλια και τηλέφωνα ανάγκης σε ένα σημείο, και εκτυπώσιμη αναφορά. Στο demo θα τα δείτε με
              ενδεικτικά στοιχεία.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Ασφάλεια */}
      <section id="dedomena" className="scroll-mt-16 bg-sand py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <Reveal>
            <h2 className="text-3xl font-extrabold text-balance sm:text-5xl">Μιλάμε για το παιδί σας</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-stone-600">
              Γι’ αυτό λέμε καθαρά τι γίνεται με όσα γράφετε. Δείτε την{' '}
              <Link href="/privacy" className="font-bold whitespace-nowrap text-brand-700 underline underline-offset-4">
                Πολιτική Απορρήτου
              </Link>
              .
            </p>
          </Reveal>

          <div className="mt-12 grid gap-5 text-left md:grid-cols-3">
            {[
              { Icon: Lock, title: 'Κρυπτογράφηση', text: 'Στη μεταφορά (TLS) και στην αποθήκευση των δεδομένων.' },
              {
                Icon: KeyRound,
                title: 'Πρόσβαση μόνο στην υπόθεσή σας',
                text: 'Κάθε γονέας βλέπει μόνο τα δεδομένα της δικής του υπόθεσης.',
              },
              {
                Icon: Trash2,
                title: 'Διαγραφή λογαριασμού',
                text: 'Διαγράφετε τον λογαριασμό σας μόνοι σας, μέσα από την εφαρμογή.',
              },
            ].map(({ Icon, title, text }) => (
              <Reveal key={title}>
                <div className="h-full rounded-3xl bg-white p-7 shadow-[0_25px_45px_-30px_rgb(14_20_54/0.45)] transition duration-300 hover:-translate-y-1.5">
                  <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-[0_14px_24px_-10px_rgb(48_73_211/0.7)]">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-extrabold">{title}</h3>
                  <p className="mt-2 text-stone-600">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Συχνές ερωτήσεις */}
      <section id="erotiseis" className="scroll-mt-16 py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-extrabold sm:text-5xl">Συχνές ερωτήσεις</h2>
          <div className="mt-10 space-y-3">
            {faqs.map(({ q, a }) => (
              <details key={q} className="group rounded-2xl border border-sand bg-white px-6 py-5 open:shadow-lg">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    className="h-5 w-5 flex-none text-coral-500 transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-stone-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Τελευταία πρόσκληση */}
      <section className="px-4 pb-16 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-brand-950 px-6 py-20 text-center text-white sm:py-28">
          <PhotoBackdrop
            src={PHOTOS.hero}
            position="object-[50%_62%]"
            veil="bg-gradient-to-br from-brand-900/90 via-brand-800/75 to-coral-600/70"
          />
          <Reveal className="relative">
            <h2 className="text-3xl font-extrabold sm:text-5xl">Ξεκινήστε σήμερα</h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-brand-100">
              Δείτε το demo ή δημιουργήστε τον λογαριασμό σας.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              {demoButton('Άνοιγμα του demo')}
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-full bg-white px-8 py-4 text-lg font-bold text-ink transition hover:-translate-y-0.5"
              >
                Δημιουργία λογαριασμού
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="bg-brand-950 py-10 text-brand-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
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

import { ArrowLeftRight, CalendarDays, Check, MessageSquare, Receipt, Sparkles } from 'lucide-react';

// Κινητό με ενδεικτικές οθόνες της εφαρμογής (264 x 540). Τα στοιχεία είναι παραδείγματα.
export function Phone({
  screen,
  className = '',
}: {
  screen: 'calendar' | 'messages' | 'expenses';
  className?: string;
}) {
  const Screen = { calendar: CalendarScreen, messages: MessagesScreen, expenses: ExpensesScreen }[screen];

  return (
    <div className={`phone-body h-[540px] w-[264px] flex-none rounded-[2.9rem] p-[9px] ${className}`} aria-hidden="true">
      <div className="relative flex h-full flex-col overflow-hidden rounded-[2.35rem] bg-white text-left text-ink">
        <div className="absolute top-2 left-1/2 z-10 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-[#0a0d1e]" />
        <Screen />
        <div className="mt-auto flex justify-around border-t border-sand px-4 pt-2.5 pb-4 text-stone-400">
          <CalendarDays className={`h-5 w-5 ${screen === 'calendar' ? 'text-brand-600' : ''}`} />
          <MessageSquare className={`h-5 w-5 ${screen === 'messages' ? 'text-brand-600' : ''}`} />
          <Receipt className={`h-5 w-5 ${screen === 'expenses' ? 'text-brand-600' : ''}`} />
        </div>
      </div>
    </div>
  );
}

function ScreenHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="bg-gradient-to-br from-brand-600 to-brand-800 px-5 pt-11 pb-4 text-white">
      <p className="text-[11px] text-brand-200">{sub}</p>
      <p className="text-lg font-extrabold">{title}</p>
    </div>
  );
}

// Δεκέμβριος 2026: η 1η είναι Τρίτη. Α = μπλε, Β = κοραλλί.
const month = 'AABBBAAAABBAAABBBBBAABBAAAABBBB';

function CalendarScreen() {
  return (
    <>
      <ScreenHeader sub="Πρόγραμμα φύλαξης" title="Δεκέμβριος 2026" />
      <div className="px-3 pt-3">
        <div className="grid grid-cols-7 gap-1 text-center text-[9px] font-semibold text-stone-400">
          {['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ'].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          <span />
          {month.split('').map((p, i) => (
            <span
              key={i}
              className={`flex h-7 items-center justify-center rounded-lg text-[11px] font-bold ${
                p === 'A' ? 'bg-brand-100 text-brand-800' : 'bg-coral-100 text-coral-800'
              } ${i === 7 ? 'ring-2 ring-ink' : ''}`}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <div className="mt-3 flex gap-4 text-[10px] font-semibold text-stone-500">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-brand-500" /> Γονιός Α
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-coral-500" /> Γονιός Β
          </span>
        </div>
        <div className="mt-3 rounded-2xl border border-sand bg-paper p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-bold">
            <ArrowLeftRight className="h-3.5 w-3.5 text-coral-600" /> Αίτημα ανταλλαγής
          </p>
          <p className="mt-1 text-[11px] text-stone-500">Πέμπτη 10 με Σάββατο 12</p>
          <div className="mt-2 flex gap-2 text-[11px] font-bold">
            <span className="flex-1 rounded-lg bg-brand-600 py-1.5 text-center text-white">Αποδοχή</span>
            <span className="flex-1 rounded-lg bg-sand py-1.5 text-center">Απόρριψη</span>
          </div>
        </div>
      </div>
    </>
  );
}

function MessagesScreen() {
  return (
    <>
      <ScreenHeader sub="Μηνύματα" title="Γονιός Β" />
      <div className="space-y-2.5 px-3 pt-4 text-[11.5px] leading-snug">
        <p className="w-[82%] rounded-2xl rounded-bl-md bg-sand px-3 py-2">Την Τρίτη έχει προπόνηση στις 6.</p>
        <p className="ml-auto w-[82%] rounded-2xl rounded-br-md bg-brand-600 px-3 py-2 text-white">
          Εντάξει, θα τον πάω εγώ.
        </p>
        <p className="w-[82%] rounded-2xl rounded-bl-md bg-sand px-3 py-2">Ευχαριστώ.</p>
        <div className="rounded-2xl border-2 border-coral-300 bg-coral-50 p-3">
          <p className="flex items-center gap-1.5 font-bold text-coral-800">
            <Sparkles className="h-3.5 w-3.5" /> Έλεγχος τόνου
          </p>
          <p className="mt-1.5 text-stone-500 line-through">Πάλι ξέχασες τα αθλητικά του!</p>
          <p className="mt-1.5 rounded-xl bg-white px-2.5 py-2">
            Έμειναν τα αθλητικά του. Μπορείς να τα φέρεις την Τρίτη;
          </p>
          <p className="mt-2 rounded-lg bg-coral-500 py-1.5 text-center font-bold text-white">Χρήση της πρότασης</p>
        </div>
      </div>
    </>
  );
}

function ExpensesScreen() {
  const rows = [
    { title: 'Οδοντίατρος', payer: 'Α', amount: '90,00 €', approved: true },
    { title: 'Αγγλικά', payer: 'Β', amount: '60,00 €', approved: true },
    { title: 'Αθλητικά παπούτσια', payer: 'Α', amount: '45,00 €', approved: false },
  ];

  return (
    <>
      <ScreenHeader sub="Κοινά έξοδα" title="Ο Β οφείλει 15,00 €" />
      <ul className="space-y-2 px-3 pt-4">
        {rows.map((r) => (
          <li key={r.title} className="rounded-2xl border border-sand p-3">
            <div className="flex justify-between gap-2 text-[12px] font-bold">
              <span>{r.title}</span>
              <span className="whitespace-nowrap">{r.amount}</span>
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[10px] text-stone-500">
              <span>Πλήρωσε ο Γονιός {r.payer}</span>
              <span
                className={`flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                  r.approved ? 'bg-mint/25 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}
              >
                {r.approved && <Check className="h-3 w-3" />}
                {r.approved ? 'Εγκρίθηκε' : 'Σε αναμονή'}
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mx-3 mt-3 rounded-xl bg-brand-600 py-2.5 text-center text-[12px] font-bold text-white">
        + Νέο έξοδο
      </p>
    </>
  );
}

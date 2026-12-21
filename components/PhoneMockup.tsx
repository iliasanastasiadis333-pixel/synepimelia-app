import Image from 'next/image';

const SCREENS = {
  home: 'Αρχική οθόνη: με ποιον γονέα είναι σήμερα το παιδί και τι εκκρεμεί',
  calendar: 'Ημερολόγιο με το πρόγραμμα φύλαξης και τις δραστηριότητες του παιδιού',
  expenses: 'Κοινά έξοδα με υπόλοιπο και κατηγορίες',
  messages: 'Συνομιλία μεταξύ των δύο γονέων',
  tone: 'Πρόταση πιο ήρεμης διατύπωσης πριν σταλεί ένα έντονο μήνυμα',
};

export type ScreenName = keyof typeof SCREENS;

// Κινητό με αληθινό στιγμιότυπο της εφαρμογής (public/screens, από το demo).
export function Phone({ screen, className = '', eager = false }: { screen: ScreenName; className?: string; eager?: boolean }) {
  return (
    <div className={`phone-body w-[264px] flex-none rounded-[2.75rem] p-2.5 ${className}`}>
      <div className="overflow-hidden rounded-[2.15rem] bg-paper">
        <Image
          src={`/screens/${screen}.png`}
          alt={SCREENS[screen]}
          width={780}
          height={1688}
          sizes="264px"
          loading={eager ? 'eager' : 'lazy'}
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}

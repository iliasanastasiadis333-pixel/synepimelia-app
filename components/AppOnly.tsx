'use client';

import { useSyncExternalStore } from 'react';
import { isNativeApp } from '@/lib/nativeAuth';
import { BootScreen } from './BootScreen';
import { Logo } from './Logo';
import { PlayButton } from './PlayButton';

const subscribe = () => () => {};

// Η σύνδεση υπάρχει μόνο μέσα στην εφαρμογή (η οποία φορτώνει αυτό το site).
// Από browser εμφανίζεται μόνο η λήψη. Στην τοπική ανάπτυξη όλα μένουν ανοιχτά.
export function AppOnly({ children }: { children: React.ReactNode }) {
  const allowed = useSyncExternalStore<boolean | null>(
    subscribe,
    () => isNativeApp() || process.env.NODE_ENV !== 'production',
    () => null
  );

  if (allowed === null) return <BootScreen onlyInApp />;
  if (allowed) return <>{children}</>;

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-8 text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-6 text-[22px] leading-7 font-bold">Η Συνεπιμέλεια ανοίγει από την εφαρμογή</h1>
        <p className="mt-3 text-muted">
          Αν μόλις επιβεβαιώσατε το email σας, ανοίξτε την εφαρμογή στο κινητό και συνδεθείτε.
        </p>
        <div className="mt-6 flex justify-center">
          <PlayButton />
        </div>
      </div>
    </main>
  );
}

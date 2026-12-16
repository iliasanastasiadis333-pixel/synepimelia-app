'use client';

import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { PLAY_URL } from './PlayButton';

// Διάφανη πάνω στη φωτογραφία, ανοιχτόχρωμη μόλις αρχίσει το scroll.
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const link = scrolled ? 'text-stone-600 hover:text-ink' : 'text-white/85 hover:text-white';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? 'bg-paper/95 shadow-[0_8px_30px_-18px_rgb(21_34_56/0.45)] backdrop-blur' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Logo light={!scrolled} />
        <div className="flex items-center gap-1 sm:gap-6">
          {[
            ['#leitourgies', 'Λειτουργίες'],
            ['#pos', 'Πώς ξεκινάτε'],
            ['#dedomena', 'Ασφάλεια'],
            ['#erotiseis', 'Ερωτήσεις'],
          ].map(([href, label]) => (
            <a key={href} href={href} className={`hidden text-sm font-semibold md:inline ${link}`}>
              {label}
            </a>
          ))}
          <a
            href={PLAY_URL}
            className={`rounded-full px-4 py-2 text-sm font-bold whitespace-nowrap transition ${
              scrolled ? 'bg-brand-800 text-white hover:bg-brand-700' : 'bg-white text-brand-900'
            }`}
          >
            Λήψη
          </a>
        </div>
      </nav>
    </header>
  );
}

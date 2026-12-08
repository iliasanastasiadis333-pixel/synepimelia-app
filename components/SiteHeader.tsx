'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Logo } from './Logo';

// Διάφανη πάνω στη φωτογραφία, λευκή μόλις αρχίσει το scroll.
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
        scrolled ? 'bg-white/95 shadow-[0_8px_30px_-18px_rgb(14_20_54/0.45)] backdrop-blur' : 'bg-transparent'
      }`}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
        <Logo light={!scrolled} />
        <div className="flex items-center gap-1 sm:gap-6">
          {[
            ['#leitourgies', 'Λειτουργίες'],
            ['#dedomena', 'Ασφάλεια'],
            ['#erotiseis', 'Ερωτήσεις'],
          ].map(([href, label]) => (
            <a key={href} href={href} className={`hidden text-sm font-semibold md:inline ${link}`}>
              {label}
            </a>
          ))}
          <Link href="/login" className={`px-1 py-2 text-sm font-bold whitespace-nowrap sm:px-2 ${link}`}>
            Σύνδεση
          </Link>
          <Link
            href="/signup"
            className="rounded-full bg-coral-500 px-3.5 py-2 text-sm font-bold text-white transition hover:bg-coral-600 sm:px-5"
          >
            Εγγραφή
          </Link>
        </div>
      </nav>
    </header>
  );
}

'use client';

import { useEffect, useState } from 'react';

// Κινητό: μια μπάρα κάτω στην οθόνη που οδηγεί στη φόρμα. Κρύβεται όταν η φόρμα φαίνεται ήδη.
export function StickySignupBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const forms = Array.from(document.querySelectorAll('[data-signup]'));
    if (forms.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      setShow(visible.size === 0);
    });
    forms.forEach((form) => observer.observe(form));
    return () => observer.disconnect();
  }, []);

  return (
    <div
      aria-hidden={!show}
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] transition-transform duration-300 md:hidden ${
        show ? 'translate-y-0' : 'translate-y-full'
      }`}
    >
      <a
        href="#dokimi"
        tabIndex={show ? 0 : -1}
        className="flex min-h-12 w-full items-center justify-center rounded-xl bg-ink text-base font-semibold text-white"
      >
        Δοκιμάστε την δωρεάν
      </a>
    </div>
  );
}

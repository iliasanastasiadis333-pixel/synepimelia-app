'use client';

import { useEffect } from 'react';

// Σύντομη επιβεβαίωση στη μέση της οθόνης, με ένα ✓ που σχεδιάζεται. Φεύγει μόνη της.
export function SavedMark({ text, onDone }: { text: string; onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, 1200);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div role="status" className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center">
      <div className="card-pop w-60 rounded-[20px] border border-line bg-white px-4 py-6 text-center font-semibold shadow-xl">
        <svg viewBox="0 0 24 24" className="mx-auto mb-2 h-[76px] w-[76px] text-ok" aria-hidden="true">
          <circle cx="12" cy="12" r="11" className="fill-ok-bg" />
          <path className="draw-in" d="m7 12.5 3.4 3.4L17.2 9" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {text}
      </div>
    </div>
  );
}

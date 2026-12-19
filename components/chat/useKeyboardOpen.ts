'use client';

import { useEffect, useState } from 'react';

// Αν το πληκτρολόγιο του κινητού έχει μικρύνει την οθόνη ενώ γράφουμε σε πεδίο.
// Κοιτάζει το ύψος και όχι μόνο το focus, γιατί στο Android το πληκτρολόγιο κλείνει χωρίς να χαθεί το focus.
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const viewport = window.visualViewport;
    const height = () => viewport?.height ?? window.innerHeight;
    let width = window.innerWidth;
    let tallest = height();
    const measure = () => {
      if (window.innerWidth !== width) {
        width = window.innerWidth;
        tallest = 0;
      }
      tallest = Math.max(tallest, height());
      const focused = document.activeElement;
      const typing = focused instanceof HTMLTextAreaElement || focused instanceof HTMLInputElement;
      setOpen(typing && tallest - height() > 150);
    };
    const target = viewport ?? window;
    target.addEventListener('resize', measure);
    document.addEventListener('focusin', measure);
    document.addEventListener('focusout', measure);
    return () => {
      target.removeEventListener('resize', measure);
      document.removeEventListener('focusin', measure);
      document.removeEventListener('focusout', measure);
    };
  }, []);

  return open;
}

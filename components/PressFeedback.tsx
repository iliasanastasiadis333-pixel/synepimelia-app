'use client';

import { useEffect } from 'react';

// Το πατημένο κουμπί «βουλιάζει» λίγο. Μένει έτσι τουλάχιστον 110ms, για να φαίνεται και στο γρήγορο άγγιγμα.
export function PressFeedback() {
  useEffect(() => {
    let pressed: Element | null = null;
    let since = 0;
    const release = () => {
      const el = pressed;
      if (!el) return;
      pressed = null;
      setTimeout(() => el.classList.remove('pressed'), Math.max(0, 110 - (Date.now() - since)));
    };
    const press = (e: PointerEvent) => {
      const el = (e.target as Element).closest?.('button:not(:disabled), a.inline-flex');
      // Οι καρτέλες στο κάτω μέρος μένουν ακίνητες.
      if (!el || el.closest('nav')) return;
      release();
      pressed = el;
      since = Date.now();
      el.classList.add('pressed');
    };
    document.addEventListener('pointerdown', press);
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);
    return () => {
      document.removeEventListener('pointerdown', press);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', release);
    };
  }, []);

  return null;
}

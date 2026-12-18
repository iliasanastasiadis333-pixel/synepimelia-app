'use client';

import { useEffect, useRef, useState } from 'react';

const TRIGGER = 60; // πόσο πρέπει να τραβηχτεί η οθόνη (σε px, μετά την αντίσταση)
const MAX_PULL = 100;
const SHOW_MS = 1500; // πόση ώρα φαίνεται το λογότυπο πριν ξαναφορτώσει η σελίδα

// Μέσα σε λίστα που έχει ήδη κυλήσει, το τράβηγμα προς τα κάτω σημαίνει «πήγαινε πάνω», όχι ανανέωση.
function scrolledInside(target: EventTarget | null) {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node);
    if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight && node.scrollTop > 0) return true;
    node = node.parentElement;
  }
  return false;
}

// Τράβηγμα της οθόνης προς τα κάτω, όταν είμαστε στην κορυφή: φαίνεται το λογότυπο και η σελίδα ανανεώνεται.
export function PullToRefresh({ disabled = false }: { disabled?: boolean }) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const disabledRef = useRef(disabled);
  const startY = useRef<number | null>(null);
  const pullRef = useRef(0);
  const busy = useRef(false);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    const setPulled = (value: number) => {
      pullRef.current = value;
      setPull(value);
    };

    const onStart = (e: TouchEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const blocked =
        disabledRef.current ||
        busy.current ||
        window.scrollY > 0 ||
        !!document.querySelector('dialog[open]') ||
        !!target?.closest('input, textarea, select') ||
        scrolledInside(e.target);
      startY.current = blocked ? null : e.touches[0].clientY;
    };

    const onMove = (e: TouchEvent) => {
      if (startY.current === null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0 || window.scrollY > 0) {
        startY.current = null;
        setPulled(0);
        return;
      }
      setPulled(Math.min(dy * 0.5, MAX_PULL));
    };

    const onEnd = () => {
      const pulled = pullRef.current;
      startY.current = null;
      setPulled(0);
      if (pulled < TRIGGER || busy.current) return;
      busy.current = true;
      setRefreshing(true);
      window.setTimeout(() => window.location.reload(), SHOW_MS);
    };

    window.addEventListener('touchstart', onStart, { passive: true });
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onEnd);
    window.addEventListener('touchcancel', onEnd);
    return () => {
      window.removeEventListener('touchstart', onStart);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onEnd);
      window.removeEventListener('touchcancel', onEnd);
    };
  }, []);

  if (refreshing) {
    return (
      <div role="status" className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-paper">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-icon.png" alt="" width={512} height={512} className="h-20 w-20 animate-pulse rounded-2xl object-cover" />
        <p className="text-sm font-semibold text-muted">Ανανέωση...</p>
      </div>
    );
  }

  if (pull <= 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-1/2 z-40 -ml-6 flex h-12 w-12 items-center justify-center rounded-full border border-line bg-white shadow-sm"
      style={{ transform: `translateY(${pull + 8}px)`, opacity: Math.min(pull / TRIGGER, 1) }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-icon.png" alt="" width={512} height={512} className="h-7 w-7 rounded-lg object-cover" />
    </div>
  );
}

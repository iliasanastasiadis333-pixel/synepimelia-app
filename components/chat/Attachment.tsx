'use client';

import { useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';

// Φωτογραφία ή φωνητικό μέσα σε ένα μήνυμα. Χωρίς σύνδεσμο ακόμη, φαίνεται η περιγραφή.
export function Attachment({ type, url, label }: { type: 'image' | 'audio'; url?: string; label: string }) {
  const [open, setOpen] = useState(false);

  if (!url) return <p className="text-sm opacity-80">{label}…</p>;

  if (type === 'audio') {
    return (
      <div>
        <audio controls preload="metadata" src={url} aria-label={label} className="w-60 max-w-full" />
        <p className="mt-1 text-xs opacity-80">{label}</p>
      </div>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Άνοιγμα φωτογραφίας" className="block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="max-h-64 min-h-24 w-auto max-w-full rounded-lg object-contain" />
      </button>
      <Sheet open={open} title="Φωτογραφία" onClose={() => setOpen(false)} wide>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={label} className="mx-auto max-h-[75dvh] w-auto max-w-full rounded-lg" />
      </Sheet>
    </>
  );
}

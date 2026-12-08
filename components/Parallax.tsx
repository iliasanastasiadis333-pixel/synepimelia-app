'use client';

import { useRef } from 'react';

// Δίνει στα παιδιά τη θέση του ποντικιού (--mx, --my) για την κλάση .stage-3d.
export function Parallax({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  const set = (x: number, y: number) => {
    ref.current?.style.setProperty('--mx', String(x));
    ref.current?.style.setProperty('--my', String(y));
  };

  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        const box = e.currentTarget.getBoundingClientRect();
        set((e.clientX - box.left) / box.width - 0.5, (e.clientY - box.top) / box.height - 0.5);
      }}
      onPointerLeave={() => set(0, 0)}
    >
      {children}
    </div>
  );
}

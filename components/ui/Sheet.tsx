'use client';

import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { Button } from './Button';

type Props = { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean };

// Φύλλο στο κάτω μέρος (κινητό) ή παράθυρο στο κέντρο. Το <dialog> κρατά το focus και κλείνει με Esc.
export function Sheet({ open, ...props }: Props & { open: boolean }) {
  return open ? <SheetDialog {...props} /> : null;
}

function SheetDialog({ title, onClose, children, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className="sheet"
      style={wide ? { maxWidth: '56rem' } : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="space-y-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-[17px] leading-6 font-bold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Κλείσιμο" className="-mt-2 -mr-2 flex h-10 w-10 flex-none items-center justify-center rounded-xl text-muted hover:bg-sand">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

// Στη θέση του window.confirm.
export function ConfirmSheet({
  open,
  title,
  message,
  confirmLabel,
  danger = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} title={title} onClose={onClose}>
      <p className="text-muted">{message}</p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={onClose} className="flex-1">
          Ακύρωση
        </Button>
        <Button
          variant={danger ? 'dangerSolid' : 'primary'}
          className="flex-1"
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}

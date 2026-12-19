'use client';

import { ArrowLeftRight, CalendarPlus, MessageCircle, NotebookPen, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Sheet } from '@/components/ui/Sheet';
import { List, ListRow } from '@/components/ui/Surface';

export type QuickAction = 'expense' | 'activity' | 'swap' | 'message' | 'note';

const ACTIONS: { key: QuickAction; title: string; text: string; Icon: typeof Plus }[] = [
  { key: 'expense', title: 'Νέο έξοδο', text: 'Με φωτογραφία της απόδειξης', Icon: Wallet },
  { key: 'activity', title: 'Ραντεβού ή δραστηριότητα', text: 'Στο ημερολόγιο του παιδιού', Icon: CalendarPlus },
  { key: 'swap', title: 'Αλλαγή ημέρας', text: 'Διαλέξτε την ημέρα στο ημερολόγιο', Icon: ArrowLeftRight },
  { key: 'message', title: 'Μήνυμα', text: 'Στον άλλο γονέα', Icon: MessageCircle },
  { key: 'note', title: 'Σημείωση', text: 'Τη βλέπετε μόνο εσείς', Icon: NotebookPen },
];

// Στρογγυλό «+» στην αρχική, πάνω από τις καρτέλες.
export function QuickAdd({ onPick }: { onPick: (action: QuickAction) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(80px+env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-xl justify-end px-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Προσθήκη"
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-ink text-white shadow-lg"
        >
          <Plus className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <Sheet open={open} title="Τι θέλετε να προσθέσετε;" onClose={() => setOpen(false)}>
        <List>
          {ACTIONS.map(({ key, title, text, Icon }) => (
            <ListRow
              key={key}
              leading={<Icon className="h-5 w-5 flex-none text-muted" aria-hidden="true" />}
              title={title}
              text={text}
              onClick={() => {
                setOpen(false);
                onPick(key);
              }}
            />
          ))}
        </List>
      </Sheet>
    </>
  );
}

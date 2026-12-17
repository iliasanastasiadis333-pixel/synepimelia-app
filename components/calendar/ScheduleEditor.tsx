'use client';

import { useState } from 'react';
import { DAY_NAMES, fromWeeks, toWeeks, weekTitle, type Week } from '@/components/calendar/weeks';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { Segmented } from '@/components/ui/Segmented';
import { Surface } from '@/components/ui/Surface';
import { alternates, Custody, parentLabel, parentTone } from '@/lib/custody';

// Ποιος έχει το παιδί κάθε ημέρα, ίδια κάθε εβδομάδα ή εναλλάξ, και τι ώρα γίνεται η παράδοση.
export function ScheduleEditor({
  custody,
  needsApproval,
  busy,
  onSave,
  onClose,
}: {
  custody: Custody;
  needsApproval: boolean;
  busy: boolean;
  onSave: (days: Record<number, string>, handoverTime: string) => void;
  onClose: () => void;
}) {
  const [weeks, setWeeks] = useState<[Week, Week]>(() => toWeeks(custody.schedule));
  const [alternating, setAlternating] = useState(() => alternates(custody.schedule));
  const [time, setTime] = useState(custody.handoverTime ?? '');
  const shown = alternating ? weeks : [weeks[0]];
  const incomplete = shown.some((week) => DAY_NAMES.some((_, day) => !week[day]));

  const pick = (index: number, day: number, id: string) =>
    setWeeks((current) => current.map((week, i) => (i === index ? { ...week, [day]: id } : week)) as [Week, Week]);

  return (
    <Surface className="space-y-4 p-4">
      <p className="font-semibold">Ποιος έχει το παιδί κάθε ημέρα;</p>
      {needsApproval && <p className="text-sm text-muted">Το πρόγραμμα θα ισχύσει μόλις το εγκρίνει ο άλλος γονέας.</p>}
      <Segmented
        label="Επανάληψη προγράμματος"
        value={alternating ? 'two' : 'one'}
        onChange={(value) => setAlternating(value === 'two')}
        options={[
          { value: 'one', label: 'Κάθε εβδομάδα ίδια' },
          { value: 'two', label: 'Εναλλάξ (2 εβδομάδες)' },
        ]}
      />

      {shown.map((week, index) => (
        <div key={index} className="space-y-3">
          {alternating && <p className="pt-1 text-sm font-semibold">{weekTitle(index as 0 | 1)}</p>}
          {DAY_NAMES.map((name, day) => (
            <div key={name} className="flex items-center justify-between gap-3">
              <span className="text-sm">{name}</span>
              <div className="flex gap-1.5">
                {custody.parents.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => pick(index, day, p.id)}
                    aria-pressed={week[day] === p.id}
                    className={`min-h-10 min-w-20 rounded-lg px-3 text-sm font-semibold ${
                      week[day] === p.id ? parentTone(custody, p.id) : 'bg-sand text-muted'
                    }`}
                  >
                    {parentLabel(custody, p.id)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}

      <TextField label="Ώρα παράδοσης (προαιρετικά)" type="time" value={time} onChange={(e) => setTime(e.target.value)} />

      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose}>
          Ακύρωση
        </Button>
        <Button className="flex-1" onClick={() => onSave(fromWeeks(weeks, alternating), time)} disabled={busy || incomplete}>
          {busy ? 'Περιμένετε...' : needsApproval ? 'Αποστολή' : 'Αποθήκευση'}
        </Button>
      </div>
    </Surface>
  );
}

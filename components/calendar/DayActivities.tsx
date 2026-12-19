'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Segmented } from '@/components/ui/Segmented';
import { Sheet } from '@/components/ui/Sheet';
import { type Activity, type ActivityValues, WEEKDAY_EVERY, weekdayOf } from '@/lib/activities';
import { dateKey } from '@/lib/custodyDays';
import { shortDay } from '@/lib/dates';
import { greekError } from '@/lib/errors';

type Repeat = 'once' | 'weekly';

function ActivityForm({
  date,
  activity,
  onSave,
  onDelete,
  onClose,
}: {
  date: Date;
  activity: Activity | null;
  onSave: (values: ActivityValues, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(activity?.title ?? '');
  const [time, setTime] = useState(activity?.start_time ?? '');
  const [note, setNote] = useState(activity?.note ?? '');
  const [repeat, setRepeat] = useState<Repeat>(activity ? (activity.weekday !== null ? 'weekly' : 'once') : 'once');
  // Όσο δεν το αλλάξει ο χρήστης: ναι για μία ημέρα, όχι για κάθε εβδομάδα.
  const [chosenReminder, setReminder] = useState<boolean | null>(activity ? (activity.reminder ?? false) : null);
  const reminder = chosenReminder ?? repeat === 'once';
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Στην αλλαγή μιας υπάρχουσας δραστηριότητας κρατάμε τη δική της ημέρα ή μέρα της εβδομάδας.
  const weekday = activity?.weekday ?? weekdayOf(date);
  const day = activity?.activity_date ?? dateKey(date);
  const dayLabel = shortDay(new Date(`${day}T00:00:00`));

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(greekError(err, fallback));
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('Γράψτε τι δραστηριότητα είναι.');
    run(
      () =>
        onSave(
          {
            title: title.trim(),
            start_time: time || null,
            note: note.trim() || null,
            weekday: repeat === 'weekly' ? weekday : null,
            activity_date: repeat === 'once' ? day : null,
            reminder,
          },
          activity?.id
        ),
      'Αποτυχία αποθήκευσης'
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Τι δραστηριότητα είναι" placeholder="π.χ. Ποδόσφαιρο" maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
      <Segmented
        label="Πόσο συχνά"
        value={repeat}
        onChange={setRepeat}
        options={[
          { value: 'once', label: `Μόνο ${dayLabel}` },
          { value: 'weekly', label: 'Κάθε εβδομάδα' },
        ]}
      />
      {repeat === 'weekly' && <p className="-mt-2 text-sm text-muted">Θα εμφανίζεται {WEEKDAY_EVERY[weekday]}.</p>}
      <TextField label="Ώρα (προαιρετικά)" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
      <TextAreaField label="Σημείωση (προαιρετικά)" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      <label className="flex items-start gap-3">
        <input type="checkbox" checked={reminder} onChange={(e) => setReminder(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-ink" />
        <span>
          <span className="block font-semibold">Υπενθύμιση την προηγούμενη μέρα</span>
          <span className="block text-sm text-muted">Ειδοποίηση στο κινητό και των δύο γονέων το απόγευμα.</span>
        </span>
      </label>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Περιμένετε...' : 'Αποθήκευση'}
        </Button>
      </div>
      {activity &&
        (confirmDelete ? (
          <div className="space-y-2 rounded-xl bg-danger-bg p-3">
            <p className="text-sm font-medium text-danger">
              {activity.weekday !== null ? 'Θα φύγει από όλες τις εβδομάδες. ' : ''}Να διαγραφεί η δραστηριότητα;
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" className="flex-1" onClick={() => setConfirmDelete(false)} disabled={busy}>
                Όχι
              </Button>
              <Button variant="dangerSolid" size="sm" className="flex-1" onClick={() => run(() => onDelete(activity.id), 'Η διαγραφή απέτυχε')} disabled={busy}>
                Ναι, διαγραφή
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" block onClick={() => setConfirmDelete(true)} disabled={busy}>
            Διαγραφή δραστηριότητας
          </Button>
        ))}
    </form>
  );
}

// Οι δραστηριότητες του παιδιού για την ημέρα που επιλέχθηκε στο ημερολόγιο.
export function DayActivities({
  date,
  activities,
  onSave,
  onDelete,
}: {
  date: Date;
  activities: Activity[];
  onSave: (values: ActivityValues, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState<Activity | 'new' | null>(null);

  return (
    <div className="mt-4 border-t border-line pt-4">
      <h3 className="text-sm font-semibold">Δραστηριότητες του παιδιού</h3>
      {activities.length === 0 ? (
        <p className="mt-1 text-sm text-muted">Καμία δραστηριότητα αυτή την ημέρα.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {activities.map((a) => (
            <li key={a.id}>
              <button type="button" onClick={() => setEditing(a)} aria-label={`Αλλαγή: ${a.title}`} className="flex w-full items-start gap-3 py-3 text-left">
                <span className="w-12 flex-none font-semibold tabular-nums">{a.start_time ?? '–'}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold break-words">{a.title}</span>
                  {a.note && <span className="block text-sm break-words text-muted">{a.note}</span>}
                  {a.weekday !== null && <span className="block text-xs text-muted">{WEEKDAY_EVERY[a.weekday][0].toUpperCase() + WEEKDAY_EVERY[a.weekday].slice(1)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="secondary" block className="mt-3" onClick={() => setEditing('new')}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Προσθήκη δραστηριότητας
      </Button>

      <Sheet open={editing !== null} title={editing === 'new' ? 'Νέα δραστηριότητα' : 'Αλλαγή δραστηριότητας'} onClose={() => setEditing(null)}>
        <ActivityForm
          date={date}
          activity={editing === 'new' ? null : editing}
          onSave={async (values, id) => {
            await onSave(values, id);
            setEditing(null);
          }}
          onDelete={async (id) => {
            await onDelete(id);
            setEditing(null);
          }}
          onClose={() => setEditing(null)}
        />
      </Sheet>
    </div>
  );
}

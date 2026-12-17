import { DAY_NAMES, toWeeks, weekTitle } from '@/components/calendar/weeks';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import { alternates, Custody, parentLabel, parentPhrase, parentTone, Proposal } from '@/lib/custody';

// Η πρόταση νέου προγράμματος, με σημειωμένο ό,τι αλλάζει.
export function ScheduleProposal({
  custody,
  proposal,
  busy,
  onAnswer,
}: {
  custody: Custody;
  proposal: Proposal;
  busy: boolean;
  onAnswer: (action: 'approve' | 'decline' | 'cancel') => void;
}) {
  const mine = proposal.proposed_by_id === custody.me;
  const days = Object.fromEntries(proposal.days.map((id, slot) => [slot, id]));
  const proposed = toWeeks(days);
  const current = toWeeks(custody.schedule);
  const hasSchedule = Object.keys(custody.schedule).length > 0;
  const alternating = alternates(days);
  const time = proposal.handover_time;

  return (
    <Surface className="space-y-3 p-4">
      <p className="font-semibold">
        {mine ? 'Η πρότασή σας περιμένει έγκριση' : `${parentPhrase(custody, proposal.proposed_by_id, 'subject')} προτείνει νέο πρόγραμμα`}
      </p>
      {(alternating ? ([0, 1] as const) : ([0] as const)).map((index) => (
        <div key={index}>
          {alternating && <p className="pt-1 text-sm font-semibold">{weekTitle(index)}</p>}
          <ul className="divide-y divide-line">
            {DAY_NAMES.map((name, day) => {
              const id = proposed[index][day];
              const changed = hasSchedule && current[index][day] !== id;
              return (
                <li key={name} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className={changed ? 'font-bold' : ''}>
                    {name}
                    {changed && ' (αλλάζει)'}
                  </span>
                  <span className={`min-w-20 rounded-lg px-3 py-1 text-center font-semibold ${parentTone(custody, id)}`}>
                    {parentLabel(custody, id)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <p className={`text-sm ${time !== custody.handoverTime ? 'font-bold' : ''}`}>
        Ώρα παράδοσης: {time ?? 'χωρίς συγκεκριμένη ώρα'}
        {time !== custody.handoverTime && ' (αλλάζει)'}
      </p>
      {mine ? (
        <Button variant="secondary" block onClick={() => onAnswer('cancel')} disabled={busy}>
          Απόσυρση πρότασης
        </Button>
      ) : (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => onAnswer('approve')} disabled={busy}>
            Αποδοχή
          </Button>
          <Button variant="secondary" className="flex-1" onClick={() => onAnswer('decline')} disabled={busy}>
            Απόρριψη
          </Button>
        </div>
      )}
    </Surface>
  );
}

'use client';

import { CustodyCalendar } from '@/components/CustodyCalendar';
import { SwapRequestsList } from '@/components/SwapRequestsList';
import { Segmented } from '@/components/ui/Segmented';
import { useSwaps } from '@/lib/swaps';

export type CalendarView = 'month' | 'requests';

// Το ημερολόγιο και τα αιτήματα ανταλλαγής είναι η ίδια δουλειά.
export function CalendarSection({
  caseId,
  isDemoMode,
  view,
  onViewChange,
}: {
  caseId: string;
  isDemoMode: boolean;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
}) {
  const swaps = useSwaps(caseId, isDemoMode);

  return (
    <div className="space-y-4">
      <Segmented
        label="Προβολή ημερολογίου"
        value={view}
        onChange={onViewChange}
        options={[
          { value: 'month', label: 'Μήνας' },
          { value: 'requests', label: swaps.pending.length ? `Αιτήματα (${swaps.pending.length})` : 'Αιτήματα' },
        ]}
      />
      {view === 'month' ? <CustodyCalendar caseId={caseId} onSwapSent={swaps.reload} /> : <SwapRequestsList swaps={swaps} />}
    </div>
  );
}

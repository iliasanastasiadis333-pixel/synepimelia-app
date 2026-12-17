'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextAreaField } from '@/components/ui/Field';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { StatusBadge, type Status } from '@/components/ui/StatusBadge';
import { List, ListRow, SectionLabel, Surface } from '@/components/ui/Surface';
import { Custody, EMPTY_CUSTODY, parentPhrase } from '@/lib/custody';
import { fromKey, shortDay } from '@/lib/dates';
import { greekError } from '@/lib/errors';
import type { SwapRequest, useSwaps } from '@/lib/swaps';

const STATUS: Record<SwapRequest['status'], { status: Status; label: string }> = {
  pending: { status: 'pending', label: 'Εκκρεμεί' },
  approved: { status: 'approved', label: 'Εγκρίθηκε' },
  declined: { status: 'rejected', label: 'Απορρίφθηκε' },
  withdrawn: { status: 'neutral', label: 'Ανακλήθηκε' },
  cancelled: { status: 'neutral', label: 'Ακυρώθηκε' },
};

export function SwapRequestsList({ swaps }: { swaps: ReturnType<typeof useSwaps> }) {
  const { me, parents, requests, loading, error: loadError, respond } = swaps;
  const [answer, setAnswer] = useState<{ id: string; status: 'approved' | 'declined' } | null>(null);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const custody: Custody = { ...EMPTY_CUSTODY, me, parents };
  const open = requests.filter((r) => r.status === 'pending');
  const history = requests.filter((r) => r.status !== 'pending');

  const close = () => {
    setAnswer(null);
    setNotes('');
    setError('');
  };

  const handleCancel = async (id: string) => {
    setIsSubmitting(true);
    setError('');
    setNotice('');
    try {
      await respond(id, 'cancelled');
      setNotice('Το αίτημα ακυρώθηκε.');
    } catch (err) {
      setError(greekError(err, 'Το αίτημα δεν ακυρώθηκε. Δοκιμάστε ξανά.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRespond = async () => {
    if (!answer) return;
    setIsSubmitting(true);
    setError('');
    try {
      await respond(answer.id, answer.status, notes);
      close();
      setNotice('Η απάντηση στάλθηκε.');
    } catch (err) {
      setError(greekError(err, 'Η απάντηση δεν στάλθηκε. Δοκιμάστε ξανά.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <SkeletonList />;
  if (loadError) return <Notice tone="error">{loadError}</Notice>;

  return (
    <div className="space-y-6">
      {notice && <Notice tone="success">{notice}</Notice>}
      {error && !answer && <Notice tone="error">{error}</Notice>}

      {requests.length === 0 && <EmptyState title="Δεν υπάρχουν αιτήματα" text="Για νέο αίτημα, επιλέξτε μια ημέρα στον μήνα." />}

      {open.map((r) => {
        const mine = r.requested_by_id === me;
        return (
          <Surface key={r.id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">
                  {mine ? 'Ζητήσατε αλλαγή' : `${parentPhrase(custody, r.requested_by_id, 'subject')} ζητά αλλαγή`}
                </p>
                <p className="text-sm text-muted">Στάλθηκε {new Date(r.created_at).toLocaleDateString('el-GR')}</p>
              </div>
              <StatusBadge status="pending">Εκκρεμεί</StatusBadge>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
              <div>
                <dt className="text-xs text-muted">{mine ? 'Δίνετε' : 'Δίνει'}</dt>
                <dd className="font-semibold tabular-nums">{shortDay(fromKey(r.original_date))}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{mine ? 'Ζητάτε' : 'Ζητά'}</dt>
                <dd className="font-semibold tabular-nums">{shortDay(fromKey(r.requested_date))}</dd>
              </div>
            </dl>
            {mine && (
              <Button variant="secondary" block className="mt-4" onClick={() => handleCancel(r.id)} disabled={isSubmitting}>
                Ακύρωση αιτήματος
              </Button>
            )}
            {!mine && (
              <div className="mt-4 flex gap-2">
                <Button className="flex-1" onClick={() => setAnswer({ id: r.id, status: 'approved' })}>
                  Αποδοχή
                </Button>
                <Button variant="secondary" className="flex-1" onClick={() => setAnswer({ id: r.id, status: 'declined' })}>
                  Απόρριψη
                </Button>
              </div>
            )}
          </Surface>
        );
      })}

      {history.length > 0 && (
        <section>
          <SectionLabel>Ιστορικό</SectionLabel>
          <List>
            {history.map((r) => (
              <ListRow
                key={r.id}
                title={`${shortDay(fromKey(r.original_date))} με ${shortDay(fromKey(r.requested_date))}`}
                text={`Από ${parentPhrase(custody, r.requested_by_id, 'object')}.${r.response_notes ? ` «${r.response_notes}»` : ''}`}
                trailing={<StatusBadge status={STATUS[r.status].status}>{STATUS[r.status].label}</StatusBadge>}
              />
            ))}
          </List>
        </section>
      )}

      <Sheet open={!!answer} title={answer?.status === 'declined' ? 'Απόρριψη αιτήματος' : 'Αποδοχή αιτήματος'} onClose={close}>
        <TextAreaField label="Σχόλιο (προαιρετικό)" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} />
        {error && <Notice tone="error">{error}</Notice>}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={close}>
            Ακύρωση
          </Button>
          <Button variant={answer?.status === 'declined' ? 'dangerSolid' : 'primary'} className="flex-1" onClick={handleRespond} disabled={isSubmitting}>
            {isSubmitting ? 'Αποστολή...' : answer?.status === 'declined' ? 'Απόρριψη' : 'Αποδοχή'}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

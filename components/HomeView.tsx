'use client';

import { useEffect, useState } from 'react';
import { periodDates } from '@/components/calendar/HolidayPeriods';
import { InviteCard } from '@/components/InviteCard';
import { ChildAvatar } from '@/components/child/ChildAvatar';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { List, ListRow, SectionLabel } from '@/components/ui/Surface';
import { Custody, custodyParent, EMPTY_CUSTODY, isHandover, loadCustody, parentPhrase, parentTone } from '@/lib/custody';
import { fromKey, onDay, shortDay } from '@/lib/dates';
import { loadChildPhoto } from '@/lib/childPhoto';
import { DEMO_MOM, demoMessages } from '@/lib/demo';
import { balance, EMPTY_LEDGER, euro, Ledger, loadLedger } from '@/lib/expenses';
import { supabase } from '@/lib/supabaseClient';
import { useSwaps } from '@/lib/swaps';

export type HomeTarget = 'calendar' | 'swaps' | 'expenses' | 'messages';

type LastMessage = { content: string; sender_id: string; created_at: string };

const addDays = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

// Η αρχική οθόνη: πρώτα ποιος έχει το παιδί, μετά ό,τι περιμένει τον γονέα.
export function HomeView({
  caseId,
  childName,
  isDemoMode,
  onOpen,
  onReady,
}: {
  caseId: string;
  childName?: string;
  isDemoMode: boolean;
  onOpen: (t: HomeTarget) => void;
  onReady?: () => void;
}) {
  const [custody, setCustody] = useState<Custody>(EMPTY_CUSTODY);
  const [custodyState, setCustodyState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [ledger, setLedger] = useState<Ledger>(EMPTY_LEDGER);
  const [userId, setUserId] = useState<string | null>(null);
  const [lastMessage, setLastMessage] = useState<LastMessage | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const swaps = useSwaps(caseId, isDemoMode);

  useEffect(() => {
    // Κάθε ενότητα φορτώνει χωριστά: αν αποτύχει μία, οι άλλες εμφανίζονται κανονικά.
    loadCustody(caseId, isDemoMode)
      .then((next) => {
        setCustody(next);
        setCustodyState('ready');
      })
      .catch((err) => {
        console.error(err);
        setCustodyState('error');
      });
    loadLedger(caseId, isDemoMode).then(setLedger).catch(console.error);
    if (!isDemoMode) loadChildPhoto(caseId).then(setPhoto).catch(console.error);

    const loadRest = async () => {
      if (isDemoMode) {
        setUserId(DEMO_MOM);
        setLastMessage(demoMessages().at(-1)!);
        return;
      }
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? '');

      const { data: messages } = await supabase
        .from('messages')
        .select('content, sender_id, created_at')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false })
        .limit(1);
      setLastMessage(messages?.[0] ?? null);
    };
    loadRest().catch((err) => {
      console.error(err);
      setUserId('');
    });
  }, [caseId, isDemoMode]);

  // Όταν φορτώσουν όλα, φεύγει η οθόνη ανοίγματος.
  const ready = custodyState !== 'loading' && userId !== null && !swaps.loading;
  useEffect(() => {
    if (ready) onReady?.();
  }, [ready, onReady]);

  const today = new Date();
  const todayParent = custodyParent(custody, today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const change = Array.from({ length: 31 }, (_, i) => addDays(today, i + 1)).find(
    (d) => custodyParent(custody, d) && custodyParent(custody, d) !== todayParent
  );
  const b = balance(ledger, userId ?? '');
  const toApprove = userId ? ledger.expenses.filter((e) => e.status === 'pending' && e.paid_by_id !== userId) : [];
  const toConfirm = userId ? ledger.settlements.filter((s) => s.status === 'pending' && s.to_id === userId) : [];
  const periodsToAnswer = custody.periodRequests.filter((p) => p.status === 'pending' && p.proposed_by_id !== custody.me);
  const proposal = custody.proposal?.status === 'pending' ? custody.proposal : null;
  const toAnswer = proposal && proposal.proposed_by_id !== custody.me ? proposal : null;
  const waiting = swaps.pending.length + toApprove.length + toConfirm.length + periodsToAnswer.length + (toAnswer ? 1 : 0);
  const swapCustody: Custody = { ...EMPTY_CUSTODY, me: swaps.me, parents: swaps.parents };

  return (
    <div className="space-y-6 pb-16">
      <InviteCard caseId={caseId} isDemoMode={isDemoMode} />

      {custodyState === 'loading' ? (
        <SkeletonList rows={2} />
      ) : custodyState === 'error' ? (
        <Notice tone="error">Δεν φορτώθηκε το πρόγραμμα. Ανοίξτε ξανά την εφαρμογή.</Notice>
      ) : (
        <button type="button" onClick={() => onOpen('calendar')} className="relative block w-full rounded-2xl border border-line bg-white p-4 text-left">
          {childName && (
            <span className="absolute top-4 right-4">
              <ChildAvatar name={childName} url={photo} />
            </span>
          )}
          <span className={`block text-xs font-semibold text-muted ${childName ? 'pr-20' : ''}`}>{childName ? `${childName} · σήμερα${todayParent ? ' με' : ''}` : todayParent ? 'Σήμερα το παιδί είναι με' : 'Σήμερα'}</span>
          <span className={`mt-0.5 block text-[32px] leading-tight font-bold ${childName ? 'pr-20' : ''}`}>
            {todayParent ? parentPhrase(custody, todayParent, 'object') : 'Χωρίς πρόγραμμα'}
          </span>
          <span className={`mt-0.5 block text-sm text-muted ${childName ? 'pr-20' : ''}`}>
            {!todayParent
              ? proposal
                ? 'Το πρόγραμμα που προτάθηκε περιμένει έγκριση.'
                : 'Ορίστε το εβδομαδιαίο πρόγραμμα στο Ημερολόγιο.'
              : change
                ? `Αλλαγή ${onDay(change)}${custody.handoverTime && isHandover(custody, change) ? ` στις ${custody.handoverTime}` : ''}`
                : 'Δεν υπάρχει αλλαγή τον επόμενο μήνα.'}
          </span>
          <span className="mt-4 grid grid-cols-7 gap-1.5">
            {week.map((d, i) => {
              const parent = custodyParent(custody, d);
              return (
                <span key={i} className="text-center">
                  <span className="block text-xs text-muted">{d.toLocaleDateString('el-GR', { weekday: 'short' }).slice(0, 2)}</span>
                  <span
                    className={`mt-1 flex h-10 items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                      parent ? parentTone(custody, parent) : 'bg-sand text-muted'
                    } ${i === 0 ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                  >
                    {d.getDate()}
                  </span>
                </span>
              );
            })}
          </span>
        </button>
      )}

      <section>
        <SectionLabel>Περιμένουν εσάς</SectionLabel>
        {swaps.loading || userId === null || custodyState === 'loading' ? (
          <SkeletonList rows={1} />
        ) : (
          <List>
            {toAnswer && (
              <ListRow
                title="Νέο εβδομαδιαίο πρόγραμμα"
                text={`Πρόταση από ${parentPhrase(custody, toAnswer.proposed_by_id, 'object')}`}
                trailing={<StatusBadge status="pending">Απάντηση</StatusBadge>}
                onClick={() => onOpen('calendar')}
              />
            )}
            {periodsToAnswer.map((p) => (
              <ListRow
                key={p.id}
                title={p.title}
                text={`${periodDates(p)}, από ${parentPhrase(custody, p.proposed_by_id, 'object')}`}
                trailing={<StatusBadge status="pending">Απάντηση</StatusBadge>}
                onClick={() => onOpen('calendar')}
              />
            ))}
            {toConfirm.map((s) => (
              <ListRow
                key={s.id}
                title="Επιβεβαίωση πληρωμής"
                text={`${euro(s.amount)}, από τον άλλο γονέα`}
                trailing={<StatusBadge status="pending">Επιβεβαίωση</StatusBadge>}
                onClick={() => onOpen('expenses')}
              />
            ))}
            {swaps.pending.map((r) => (
              <ListRow
                key={r.id}
                title="Αλλαγή ημέρας"
                text={`${shortDay(fromKey(r.original_date))} με ${shortDay(fromKey(r.requested_date))}, από ${parentPhrase(swapCustody, r.requested_by_id, 'object')}`}
                trailing={<StatusBadge status="pending">Απάντηση</StatusBadge>}
                onClick={() => onOpen('swaps')}
              />
            ))}
            {toApprove.map((e) => (
              <ListRow
                key={e.id}
                title={e.description}
                text={`${euro(e.amount)}, από τον άλλο γονέα`}
                trailing={<StatusBadge status="pending">Έγκριση</StatusBadge>}
                onClick={() => onOpen('expenses')}
              />
            ))}
            {waiting === 0 && <ListRow title="Δεν σας περιμένει κάτι" text="Αιτήματα ανταλλαγής" onClick={() => onOpen('swaps')} />}
          </List>
        )}
        {swaps.error && <p className="mt-2 px-1 text-sm text-danger">{swaps.error}</p>}
      </section>

      <section>
        <SectionLabel>Με μια ματιά</SectionLabel>
        {userId === null ? (
          <SkeletonList rows={2} />
        ) : (
          <List>
            <ListRow
              title={b.label}
              text="Από τα εγκεκριμένα έξοδα"
              trailing={<span className="font-semibold whitespace-nowrap tabular-nums">{euro(b.amount)}</span>}
              onClick={() => onOpen('expenses')}
            />
            <ListRow
              title="Μηνύματα"
              text={lastMessage ? `${lastMessage.sender_id === userId ? 'Εσείς: ' : ''}${lastMessage.content}` : 'Δεν υπάρχουν μηνύματα ακόμη'}
              trailing={
                lastMessage && (
                  <span className="text-xs whitespace-nowrap text-muted tabular-nums">
                    {new Date(lastMessage.created_at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
                  </span>
                )
              }
              onClick={() => onOpen('messages')}
            />
          </List>
        )}
      </section>
    </div>
  );
}

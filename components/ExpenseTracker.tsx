'use client';

import { Banknote, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ExpenseForm, type ExpenseValues } from '@/components/expenses/ExpenseForm';
import { SettleForm, type Direction } from '@/components/expenses/SettleForm';
import { Button } from '@/components/ui/Button';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { SavedMark } from '@/components/ui/SavedMark';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { StatusBadge, type Status } from '@/components/ui/StatusBadge';
import { List, SectionLabel, Surface } from '@/components/ui/Surface';
import { authHeaders } from '@/lib/authHeaders';
import { fromKey } from '@/lib/dates';
import { DEMO_DAD, isDemo } from '@/lib/demo';
import { greekError } from '@/lib/errors';
import {
  balance as computeBalance,
  CATEGORIES,
  EMPTY_LEDGER,
  euro,
  Expense,
  Ledger,
  loadLedger,
  myShare,
  paidOn,
  Settlement,
} from '@/lib/expenses';

const STATUS: Record<Expense['status'], { status: Status; label: string }> = {
  pending: { status: 'pending', label: 'Εκκρεμεί' },
  approved: { status: 'approved', label: 'Εγκρίθηκε' },
  rejected: { status: 'rejected', label: 'Απορρίφθηκε' },
};

const PAYMENT_STATUS: Record<Settlement['status'], { status: Status; label: string }> = {
  pending: { status: 'pending', label: 'Περιμένει' },
  confirmed: { status: 'approved', label: 'Επιβεβαιώθηκε' },
  rejected: { status: 'rejected', label: 'Δεν επιβεβαιώθηκε' },
};

const day = (date: Date) => date.toLocaleDateString('el-GR');

// Στέλνει στον server και πετάει το μήνυμα λάθους του.
async function send(url: string, method: string, body?: FormData | object) {
  const headers: Record<string, string> = await authHeaders();
  // Στο FormData το Content-Type το βάζει ο browser.
  if (body instanceof FormData) delete headers['Content-Type'];
  const response = await fetch(url, { method, headers, body: body instanceof FormData ? body : body && JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error);
}

export function ExpenseTracker({ caseId, startNew = false }: { caseId: string; startNew?: boolean }) {
  const [isDemoMode] = useState(isDemo);
  const [ledger, setLedger] = useState<Ledger>(EMPTY_LEDGER);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Expense | 'new' | null>(startNew ? 'new' : null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ id: string; url: string } | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [settling, setSettling] = useState<Direction | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  // Τα έξοδα που υπήρχαν πριν από την τελευταία προσθήκη: όποιο λείπει από εδώ είναι το νέο.
  const [before, setBefore] = useState<Set<string> | null>(null);
  const addedRow = useRef<HTMLLIElement>(null);
  // Όταν φύγει η επιβεβαίωση, η νέα γραμμή έρχεται στην οθόνη.
  const hideSaved = useCallback(() => {
    setSaved(false);
    addedRow.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);
  const isAdded = (id: string) => !!before && !before.has(id);

  const load = useCallback(
    () =>
      loadLedger(caseId, isDemoMode)
        .then((next) => {
          setLedger(next);
          setError('');
        })
        .catch((err) => {
          console.error('Σφάλμα φόρτωσης εξόδων:', err);
          setError(greekError(err, 'Αποτυχία φόρτωσης εξόδων'));
        })
        .finally(() => setIsLoading(false)),
    [caseId, isDemoMode]
  );

  useEffect(() => {
    load();
  }, [load]);

  const { me, expenses, settlements } = ledger;
  const balance = computeBalance(ledger, me);
  const open = expenses.find((e) => e.id === openId) ?? null;
  // Το νέο έξοδο ξεκινά με την αναλογία του τελευταίου εγκεκριμένου.
  const lastApproved = expenses.find((e) => e.status === 'approved');
  const defaultShare = lastApproved ? 100 - myShare(lastApproved, me) : 50;
  const needsMe = (e: Expense) => e.status === 'pending' && e.paid_by_id !== me;
  const toApprove = expenses.filter(needsMe);
  const toConfirm = settlements.filter((s) => s.status === 'pending' && s.to_id === me);
  // Πληρωμές μου που περιμένουν επιβεβαίωση, για να μην ξαναπροταθεί το ίδιο ποσό.
  const awaiting = settlements.filter((s) => s.status === 'pending' && s.from_id === me).reduce((n, s) => n + s.amount, 0);
  const history = [
    ...expenses.filter((e) => !needsMe(e)).map((e) => ({ expense: e, payment: null, date: paidOn(e) })),
    ...settlements
      .filter((s) => !toConfirm.includes(s))
      .map((s) => ({ expense: null, payment: s, date: fromKey(s.paid_on) })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime());
  const byCategory = Object.entries(CATEGORIES)
    .map(([key, c]) => ({
      ...c,
      key,
      sum: expenses.filter((e) => e.category === key && e.status === 'approved').reduce((n, e) => n + e.amount, 0),
    }))
    .filter((c) => c.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  // Στη δοκιμαστική λειτουργία οι αλλαγές γίνονται μόνο στην οθόνη.
  const run = async (demo: (current: Ledger) => Ledger, real: () => Promise<void>) => {
    if (isDemoMode) return setLedger(demo);
    await real();
    await load();
  };

  const act = async (demo: (current: Ledger) => Ledger, real: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await run(demo, real);
    } catch (err) {
      console.error(err);
      await load();
      setError(greekError(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const save = async (values: ExpenseValues) => {
    const existing = editing === 'new' ? null : editing;
    const known = new Set(expenses.map((e) => e.id));
    const fields = { description: values.description, amount: values.amount, category: values.category, expense_date: values.date, other_share: values.otherShare };
    await run(
      (current) => {
        const has_receipt = values.receipt ? true : values.removeReceipt ? false : !!existing?.has_receipt;
        const next: Expense = existing
          ? { ...existing, ...fields, has_receipt, status: 'pending', approved_by_id: null }
          : { ...fields, has_receipt, id: `demo-${Date.now()}`, paid_by_id: me, status: 'pending', created_at: new Date().toISOString() };
        return {
          ...current,
          expenses: existing ? current.expenses.map((e) => (e.id === existing.id ? next : e)) : [next, ...current.expenses],
        };
      },
      () => {
        const form = new FormData();
        if (existing) form.set('id', existing.id);
        else form.set('case_id', caseId);
        form.set('description', values.description);
        form.set('amount', String(values.amount));
        form.set('category', values.category);
        form.set('date', values.date);
        form.set('other_share', String(values.otherShare));
        if (values.receipt) form.set('receipt', values.receipt);
        if (values.removeReceipt) form.set('remove_receipt', 'true');
        return send('/api/expenses', 'POST', form);
      }
    );
    setEditing(null);
    setSaved(true);
    if (!existing) setBefore(known);
  };

  const close = () => {
    setOpenId(null);
    setReceipt(null);
    setError('');
  };

  const answer = (expense: Expense, action: 'approve' | 'reject') =>
    act(
      (current) => ({
        ...current,
        expenses: current.expenses.map((e) => (e.id === expense.id ? { ...e, status: action === 'approve' ? 'approved' : 'rejected' } : e)),
      }),
      () => send('/api/expenses', 'PATCH', { id: expense.id, action, amount: expense.amount, share: expense.other_share }),
      'Η απάντηση δεν στάλθηκε.'
    );

  const remove = (expense: Expense) =>
    act(
      (current) => ({ ...current, expenses: current.expenses.filter((e) => e.id !== expense.id) }),
      () => send(`/api/expenses?id=${expense.id}`, 'DELETE'),
      'Αποτυχία διαγραφής'
    );

  const settle = async (amount: number, date: string) => {
    const direction = settling!;
    await run(
      (current) => ({
        ...current,
        settlements: [
          {
            id: `demo-${Date.now()}`,
            from_id: direction === 'paid' ? me : DEMO_DAD,
            to_id: direction === 'paid' ? DEMO_DAD : me,
            amount,
            paid_on: date,
            status: direction === 'paid' ? 'pending' : 'confirmed',
            created_at: new Date().toISOString(),
          },
          ...current.settlements,
        ],
      }),
      () => send('/api/expenses/settle', 'POST', { caseId, amount, date, direction })
    );
    setSettling(null);
  };

  const answerPayment = (payment: Settlement, action: 'confirm' | 'reject') =>
    act(
      (current) => ({
        ...current,
        settlements: current.settlements.map((s) => (s.id === payment.id ? { ...s, status: action === 'confirm' ? 'confirmed' : 'rejected' } : s)),
      }),
      () => send('/api/expenses/settle', 'PATCH', { id: payment.id, action }),
      'Η απάντηση δεν στάλθηκε.'
    );

  const withdrawPayment = (payment: Settlement) =>
    act(
      (current) => ({ ...current, settlements: current.settlements.filter((s) => s.id !== payment.id) }),
      () => send(`/api/expenses/settle?id=${payment.id}`, 'DELETE'),
      'Η πληρωμή δεν αποσύρθηκε.'
    );

  const showReceipt = async (expense: Expense) => {
    setError('');
    try {
      const response = await fetch(`/api/expenses?receipt=${expense.id}`, { headers: await authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setReceipt({ id: expense.id, url: data.url });
    } catch (err) {
      setError(greekError(err, 'Δεν φορτώθηκε η απόδειξη.'));
    }
  };

  const row = (expense: Expense) => {
    const Icon = (CATEGORIES[expense.category] ?? CATEGORIES.Other).Icon;
    return (
      <button type="button" onClick={() => setOpenId(expense.id)} className="flex w-full items-center gap-3 text-left">
        <Icon className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{expense.description}</span>
          <span className="flex items-center gap-1 text-sm text-muted">
            {expense.paid_by_id === me ? 'Εσείς' : 'Άλλος γονέας'} · {day(paidOn(expense))}
            {(expense.other_share ?? 50) !== 50 && ` · σας αναλογεί ${myShare(expense, me)}%`}
            {expense.has_receipt && <Paperclip className="h-3.5 w-3.5" aria-label="με απόδειξη" />}
          </span>
        </span>
        <span className="flex flex-none flex-col items-end gap-1">
          <span className="font-semibold tabular-nums">{euro(expense.amount)}</span>
          <StatusBadge status={STATUS[expense.status].status}>{STATUS[expense.status].label}</StatusBadge>
        </span>
      </button>
    );
  };

  const paymentRow = (payment: Settlement) => (
    <div className="flex items-center gap-3">
      <Banknote className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{payment.from_id === me ? 'Δώσατε χρήματα' : 'Λάβατε χρήματα'}</span>
        <span className="block text-sm text-muted">{day(fromKey(payment.paid_on))}</span>
      </span>
      <span className="flex flex-none flex-col items-end gap-1">
        <span className="font-semibold tabular-nums">{euro(payment.amount)}</span>
        <StatusBadge status={PAYMENT_STATUS[payment.status].status}>{PAYMENT_STATUS[payment.status].label}</StatusBadge>
      </span>
    </div>
  );

  const answerButtons = (yes: string, no: string, onYes: () => void, onNo: () => void) => (
    <div className="flex gap-2">
      <Button size="sm" className="flex-1" onClick={onYes} disabled={busy}>
        {yes}
      </Button>
      <Button size="sm" variant="secondary" className="flex-1" onClick={onNo} disabled={busy}>
        {no}
      </Button>
    </div>
  );

  const owedToMe = balance.difference > 0;
  const toSettle = owedToMe ? balance.amount : Math.max(0, Math.round((balance.amount - awaiting) * 100) / 100);

  return (
    <div className="space-y-6">
      <Surface className="p-4">
        <p className="text-xs font-semibold text-muted">{balance.label}</p>
        <p className="mt-0.5 text-[32px] leading-tight font-bold tabular-nums">{euro(balance.amount)}</p>
        {awaiting > 0 && <p className="text-sm text-muted">{euro(awaiting)} περιμένουν επιβεβαίωση.</p>}
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-3">
          <div>
            <dt className="text-xs text-muted">Πληρώσατε</dt>
            <dd className="font-semibold tabular-nums">{euro(balance.mine)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Πλήρωσε ο άλλος γονέας</dt>
            <dd className="font-semibold tabular-nums">{euro(balance.other)}</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted">Κάθε εγκεκριμένο έξοδο μοιράζεται με το ποσοστό του και οι πληρωμές το εξοφλούν.</p>
        {balance.difference !== 0 && (
          <Button variant="secondary" block className="mt-3" onClick={() => setSettling(owedToMe ? 'received' : 'paid')}>
            <Banknote className="h-5 w-5" aria-hidden="true" />
            {owedToMe ? 'Έλαβα χρήματα' : 'Πλήρωσα τον άλλο γονέα'}
          </Button>
        )}
      </Surface>

      <Button block onClick={() => setEditing('new')}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Προσθήκη εξόδου
      </Button>

      {error && !open && <Notice tone="error">{error}</Notice>}

      {toApprove.length + toConfirm.length > 0 && (
        <section>
          <SectionLabel>Περιμένουν την έγκρισή σας</SectionLabel>
          <List>
            {toConfirm.map((payment) => (
              <li key={payment.id} className="space-y-3 p-4">
                {paymentRow(payment)}
                <p className="text-sm text-muted">Ο άλλος γονέας δηλώνει ότι σας έδωσε αυτό το ποσό.</p>
                {answerButtons(
                  'Το έλαβα',
                  'Δεν το έλαβα',
                  () => answerPayment(payment, 'confirm'),
                  () => answerPayment(payment, 'reject')
                )}
              </li>
            ))}
            {toApprove.map((expense) => (
              <li key={expense.id} className="space-y-3 p-4">
                {row(expense)}
                {answerButtons(
                  'Έγκριση',
                  'Απόρριψη',
                  () => answer(expense, 'approve'),
                  () => answer(expense, 'reject')
                )}
              </li>
            ))}
          </List>
        </section>
      )}

      <section>
        <SectionLabel>Ιστορικό</SectionLabel>
        {isLoading ? (
          <SkeletonList />
        ) : expenses.length + settlements.length === 0 ? (
          <EmptyState title="Δεν υπάρχουν έξοδα ακόμη" text="Καταγράψτε το πρώτο και θα το δει και ο άλλος γονέας." />
        ) : history.length === 0 ? (
          <p className="px-1 text-sm text-muted">Δεν υπάρχουν άλλα έξοδα.</p>
        ) : (
          <List>
            {history.map(({ expense, payment }) =>
              expense ? (
                <li key={expense.id} ref={isAdded(expense.id) ? addedRow : undefined} className={`scroll-mb-24 p-4 ${isAdded(expense.id) ? 'row-in' : ''}`}>
                  {row(expense)}
                </li>
              ) : (
                <li key={payment!.id} className="space-y-3 p-4">
                  {paymentRow(payment!)}
                  {payment!.status === 'pending' && payment!.from_id === me && (
                    <Button size="sm" variant="secondary" block onClick={() => withdrawPayment(payment!)} disabled={busy}>
                      Απόσυρση
                    </Button>
                  )}
                </li>
              )
            )}
          </List>
        )}
      </section>

      {byCategory.length > 0 && (
        <section>
          <SectionLabel>Εγκεκριμένα ανά κατηγορία</SectionLabel>
          <Surface className="space-y-3 p-4">
            {byCategory.map((c) => (
              <div key={c.key}>
                <div className="flex justify-between text-sm">
                  <span>{c.label}</span>
                  <span className="font-semibold tabular-nums">{euro(c.sum)}</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-sand">
                  <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${(c.sum / byCategory[0].sum) * 100}%` }} />
                </div>
              </div>
            ))}
          </Surface>
        </section>
      )}

      <Sheet open={editing !== null} title={editing === 'new' ? 'Νέο έξοδο' : 'Διόρθωση εξόδου'} onClose={() => setEditing(null)}>
        <ExpenseForm expense={editing === 'new' ? null : editing} defaultShare={defaultShare} onSave={save} onClose={() => setEditing(null)} />
      </Sheet>

      <Sheet open={settling !== null} title={settling === 'received' ? 'Έλαβα χρήματα' : 'Πλήρωσα τον άλλο γονέα'} onClose={() => setSettling(null)}>
        {settling && <SettleForm direction={settling} suggested={toSettle} onSave={settle} onClose={() => setSettling(null)} />}
      </Sheet>

      <Sheet open={open !== null} title={open?.description ?? ''} onClose={close}>
        {open && (
          <>
            <div className="flex items-end justify-between gap-3">
              <p className="text-[28px] leading-8 font-bold tabular-nums">{euro(open.amount)}</p>
              <StatusBadge status={STATUS[open.status].status}>{STATUS[open.status].label}</StatusBadge>
            </div>
            <p className="text-sm text-muted">
              {open.paid_by_id === me ? 'Πληρώσατε εσείς' : 'Πλήρωσε ο άλλος γονέας'} στις {day(paidOn(open))} ·{' '}
              {(CATEGORIES[open.category] ?? CATEGORIES.Other).label}
            </p>
            <p className="text-sm font-semibold">
              Σας αναλογεί {myShare(open, me)}%: {euro((open.amount * myShare(open, me)) / 100)}
            </p>

            {open.has_receipt &&
              (receipt?.id === open.id ? (
                // eslint-disable-next-line @next/next/no-img-element -- προσωρινός σύνδεσμος
                <img src={receipt.url} alt="Απόδειξη" className="max-h-[50vh] w-full rounded-xl object-contain" />
              ) : (
                <Button variant="secondary" block onClick={() => showReceipt(open)}>
                  <Paperclip className="h-4 w-4" aria-hidden="true" />
                  Δείτε την απόδειξη
                </Button>
              ))}

            {error && <Notice tone="error">{error}</Notice>}

            {needsMe(open) &&
              answerButtons(
                'Έγκριση',
                'Απόρριψη',
                () => {
                  close();
                  answer(open, 'approve');
                },
                () => {
                  close();
                  answer(open, 'reject');
                }
              )}

            {open.paid_by_id === me &&
              (open.status === 'approved' ? (
                <p className="text-sm text-muted">Το έξοδο έχει εγκριθεί, γι’ αυτό δεν διορθώνεται ούτε διαγράφεται.</p>
              ) : (
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setEditing(open);
                      close();
                    }}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                    Διόρθωση
                  </Button>
                  <Button
                    variant="danger"
                    className="flex-1"
                    onClick={() => {
                      setDeleting(open);
                      close();
                    }}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Διαγραφή
                  </Button>
                </div>
              ))}
          </>
        )}
      </Sheet>

      {saved && <SavedMark text="Το έξοδο αποθηκεύτηκε" onDone={hideSaved} />}

      <ConfirmSheet
        open={deleting !== null}
        title="Διαγραφή εξόδου;"
        message={deleting ? `«${deleting.description}», ${euro(deleting.amount)}. Δεν μπορεί να αναιρεθεί.` : ''}
        confirmLabel="Διαγραφή"
        danger
        onConfirm={() => deleting && remove(deleting)}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

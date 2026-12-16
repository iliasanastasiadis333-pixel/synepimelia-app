'use client';

import { Plus } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { StatusBadge, type Status } from '@/components/ui/StatusBadge';
import { List, SectionLabel, Surface } from '@/components/ui/Surface';
import { DEMO_MOM, isDemo } from '@/lib/demo';
import { balance as computeBalance, CATEGORIES, euro, Expense, loadExpenses as fetchExpenses } from '@/lib/expenses';
import { notifyExpense } from '@/lib/push';
import { supabase } from '@/lib/supabaseClient';

const STATUS: Record<Expense['status'], { status: Status; label: string }> = {
  pending: { status: 'pending', label: 'Εκκρεμεί' },
  approved: { status: 'approved', label: 'Εγκρίθηκε' },
  rejected: { status: 'rejected', label: 'Απορρίφθηκε' },
};

const EMPTY_FORM = { description: '', amount: '', category: 'Other' };

export function ExpenseTracker({ caseId }: { caseId: string }) {
  const [isDemoMode] = useState(isDemo);

  // Το id του συνδεδεμένου χρήστη (στη δοκιμαστική λειτουργία: η «Μαμά» του demo).
  const [currentUserId, setCurrentUserId] = useState(() => (isDemoMode ? DEMO_MOM : ''));

  useEffect(() => {
    if (isDemoMode) return;
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id ?? '');
    });
  }, [isDemoMode]);

  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newExpense, setNewExpense] = useState(EMPTY_FORM);
  const [missing, setMissing] = useState<{ description?: string; amount?: string }>({});
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Φόρτωση εξόδων από τη βάση
  const loadExpenses = useCallback(
    () =>
      fetchExpenses(caseId, isDemoMode)
        .then(setExpenses)
        .catch((err) => {
          console.error('Σφάλμα φόρτωσης εξόδων:', err);
          setError('Αποτυχία φόρτωσης εξόδων');
        })
        .finally(() => setIsLoading(false)),
    [caseId, isDemoMode]
  );

  useEffect(() => {
    loadExpenses();
  }, [loadExpenses]);

  const balance = computeBalance(expenses, currentUserId);
  const byCategory = Object.entries(CATEGORIES)
    .map(([key, c]) => ({
      ...c,
      key,
      sum: expenses.filter((e) => e.category === key && e.status === 'approved').reduce((n, e) => n + e.amount, 0),
    }))
    .filter((c) => c.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  const needsMe = (e: Expense) => e.status === 'pending' && e.paid_by_id !== currentUserId;
  const toApprove = expenses.filter(needsMe);
  const history = expenses.filter((e) => !needsMe(e));

  const closeForm = () => {
    setShowForm(false);
    setNewExpense(EMPTY_FORM);
    setMissing({});
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const positive = Number(newExpense.amount) >= 0.01;
    if (!newExpense.description || !positive) {
      setMissing({
        description: newExpense.description ? undefined : 'Γράψτε τι πληρώσατε.',
        amount: positive ? undefined : newExpense.amount ? 'Το ποσό πρέπει να είναι πάνω από το μηδέν.' : 'Γράψτε το ποσό.',
      });
      return;
    }

    setIsSubmitting(true);
    setError(null);

    // Demo Mode: Just add to local state
    if (isDemoMode) {
      await new Promise((r) => setTimeout(r, 400));
      const newExpenseObj: Expense = {
        id: `demo-${Date.now()}`,
        description: newExpense.description,
        amount: parseFloat(newExpense.amount),
        category: newExpense.category,
        paid_by_id: currentUserId,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      setExpenses([newExpenseObj, ...expenses]);
      closeForm();
      setIsSubmitting(false);
      return;
    }

    try {
      const { data: created, error: err } = await supabase
        .from('expenses')
        .insert({
          case_id: caseId,
          description: newExpense.description,
          amount: parseFloat(newExpense.amount),
          category: newExpense.category,
          paid_by_id: currentUserId,
          status: 'pending',
        })
        .select('id')
        .maybeSingle();

      if (err) throw err;
      if (created) notifyExpense(created.id);

      // Ανανέωση λίστας
      await loadExpenses();
      closeForm();
    } catch (err) {
      console.error('Σφάλμα προσθήκης εξόδου:', err);
      setError('Αποτυχία προσθήκης εξόδου');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (expenseId: string) => {
    // Demo Mode: Just update local state
    if (isDemoMode) {
      setExpenses(expenses.map((exp) => (exp.id === expenseId ? { ...exp, status: 'approved', approved_by_id: currentUserId } : exp)));
      return;
    }

    try {
      const { error: err } = await supabase
        .from('expenses')
        .update({ status: 'approved', approved_by_id: currentUserId })
        .eq('id', expenseId);

      if (err) throw err;
      notifyExpense(expenseId);
      await loadExpenses();
    } catch (err) {
      console.error('Σφάλμα έγκρισης:', err);
      setError('Αποτυχία έγκρισης');
    }
  };

  const handleReject = async (expenseId: string) => {
    // Demo Mode: Just update local state
    if (isDemoMode) {
      setExpenses(expenses.map((exp) => (exp.id === expenseId ? { ...exp, status: 'rejected' } : exp)));
      return;
    }

    try {
      const { error: err } = await supabase.from('expenses').update({ status: 'rejected' }).eq('id', expenseId);

      if (err) throw err;
      notifyExpense(expenseId);
      await loadExpenses();
    } catch (err) {
      console.error('Σφάλμα απόρριψης:', err);
      setError('Αποτυχία απόρριψης');
    }
  };

  const row = (expense: Expense) => {
    const Icon = (CATEGORIES[expense.category] ?? CATEGORIES.Other).Icon;
    return (
      <div className="flex items-center gap-3">
        <Icon className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{expense.description}</span>
          <span className="block text-sm text-muted">
            {expense.paid_by_id === currentUserId ? 'Εσείς' : 'Άλλος γονέας'} · {new Date(expense.created_at).toLocaleDateString('el-GR')}
          </span>
        </span>
        <span className="flex flex-none flex-col items-end gap-1">
          <span className="font-semibold tabular-nums">{euro(expense.amount)}</span>
          <StatusBadge status={STATUS[expense.status].status}>{STATUS[expense.status].label}</StatusBadge>
        </span>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <Surface className="p-4">
        <p className="text-xs font-semibold text-muted">{balance.label}</p>
        <p className="mt-0.5 text-[32px] leading-tight font-bold tabular-nums">{euro(balance.amount)}</p>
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
        <p className="mt-3 text-xs text-muted">Τα εγκεκριμένα έξοδα μοιράζονται στη μέση.</p>
      </Surface>

      <Button block onClick={() => setShowForm(true)}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Προσθήκη εξόδου
      </Button>

      {error && !showForm && <Notice tone="error">{error}</Notice>}

      {toApprove.length > 0 && (
        <section>
          <SectionLabel>Περιμένουν την έγκρισή σας</SectionLabel>
          <List>
            {toApprove.map((expense) => (
              <li key={expense.id} className="space-y-3 p-4">
                {row(expense)}
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => handleApprove(expense.id)}>
                    Έγκριση
                  </Button>
                  <Button size="sm" variant="secondary" className="flex-1" onClick={() => handleReject(expense.id)}>
                    Απόρριψη
                  </Button>
                </div>
              </li>
            ))}
          </List>
        </section>
      )}

      <section>
        <SectionLabel>Ιστορικό</SectionLabel>
        {isLoading ? (
          <SkeletonList />
        ) : expenses.length === 0 ? (
          <EmptyState title="Δεν υπάρχουν έξοδα ακόμη" text="Καταγράψτε το πρώτο και θα το δει και ο άλλος γονέας." />
        ) : history.length === 0 ? (
          <p className="px-1 text-sm text-muted">Δεν υπάρχουν άλλα έξοδα.</p>
        ) : (
          <List>
            {history.map((expense) => (
              <li key={expense.id} className="p-4">
                {row(expense)}
              </li>
            ))}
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

      <Sheet open={showForm} title="Νέο έξοδο" onClose={closeForm}>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField
            label="Περιγραφή"
            placeholder="π.χ. Σχολικά είδη"
            value={newExpense.description}
            error={missing.description}
            onChange={(e) => {
              setNewExpense({ ...newExpense, description: e.target.value });
              setMissing({ ...missing, description: undefined });
            }}
          />
          <TextField
            label="Ποσό (€)"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            placeholder="0,00"
            value={newExpense.amount}
            error={missing.amount}
            onChange={(e) => {
              setNewExpense({ ...newExpense, amount: e.target.value });
              setMissing({ ...missing, amount: undefined });
            }}
          />
          <SelectField label="Κατηγορία" value={newExpense.category} onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}>
            {Object.entries(CATEGORIES).map(([key, value]) => (
              <option key={key} value={key}>
                {value.label}
              </option>
            ))}
          </SelectField>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={closeForm}>
              Ακύρωση
            </Button>
            <Button type="submit" className="flex-1" disabled={isSubmitting}>
              {isSubmitting ? 'Αποθήκευση...' : 'Αποθήκευση'}
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

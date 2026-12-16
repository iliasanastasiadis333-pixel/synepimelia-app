'use client';

import { useState, useEffect } from 'react';
import { DEMO_MOM, isDemo } from '@/lib/demo';
import { balance as computeBalance, CATEGORIES, euro, Expense, loadExpenses as fetchExpenses } from '@/lib/expenses';
import { supabase } from '@/lib/supabaseClient';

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

  const [newExpense, setNewExpense] = useState({
    description: '',
    amount: '',
    category: 'Other',
  });

  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Φόρτωση εξόδων από τη βάση
  useEffect(() => {
    loadExpenses();
  }, [caseId]);

  const loadExpenses = async () => {
    try {
      setIsLoading(true);
      setExpenses(await fetchExpenses(caseId, isDemoMode));
    } catch (err) {
      console.error('Σφάλμα φόρτωσης εξόδων:', err);
      setError('Αποτυχία φόρτωσης εξόδων');
    } finally {
      setIsLoading(false);
    }
  };

  const balance = computeBalance(expenses, currentUserId);
  const total = balance.mine + balance.other;
  const myShare = total ? (balance.mine / total) * 100 : 50;
  const byCategory = Object.entries(CATEGORIES)
    .map(([key, c]) => ({
      ...c,
      key,
      sum: expenses.filter((e) => e.category === key && e.status === 'approved').reduce((n, e) => n + e.amount, 0),
    }))
    .filter((c) => c.sum > 0)
    .sort((a, b) => b.sum - a.sum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpense.description || !newExpense.amount) {
      setError('Συμπληρώστε όλα τα πεδία');
      return;
    }

    setIsSubmitting(true);

    // Demo Mode: Just add to local state
    if (isDemoMode) {
      await new Promise(r => setTimeout(r, 400));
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
      setNewExpense({ description: '', amount: '', category: 'Other' });
      setShowForm(false);
      setError(null);
      setIsSubmitting(false);
      return;
    }

    try {
      const { error: err } = await supabase
        .from('expenses')
        .insert({
          case_id: caseId,
          description: newExpense.description,
          amount: parseFloat(newExpense.amount),
          category: newExpense.category,
          paid_by_id: currentUserId,
          status: 'pending',
        });

      if (err) throw err;

      // Ανανέωση λίστας
      await loadExpenses();
      setNewExpense({ description: '', amount: '', category: 'Other' });
      setShowForm(false);
      setError(null);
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
      setExpenses(expenses.map(exp =>
        exp.id === expenseId
          ? { ...exp, status: 'approved', approved_by_id: currentUserId }
          : exp
      ));
      return;
    }

    try {
      const { error: err } = await supabase
        .from('expenses')
        .update({ status: 'approved', approved_by_id: currentUserId })
        .eq('id', expenseId);

      if (err) throw err;
      await loadExpenses();
    } catch (err) {
      console.error('Σφάλμα έγκρισης:', err);
      setError('Αποτυχία έγκρισης');
    }
  };

  const handleReject = async (expenseId: string) => {
    // Demo Mode: Just update local state
    if (isDemoMode) {
      setExpenses(expenses.map(exp =>
        exp.id === expenseId
          ? { ...exp, status: 'rejected' }
          : exp
      ));
      return;
    }

    try {
      const { error: err } = await supabase
        .from('expenses')
        .update({ status: 'rejected' })
        .eq('id', expenseId);

      if (err) throw err;
      await loadExpenses();
    } catch (err) {
      console.error('Σφάλμα απόρριψης:', err);
      setError('Αποτυχία απόρριψης');
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[2rem] bg-brand-800 p-6 text-white">
        <p className="text-sm font-semibold text-brand-200">{balance.label}</p>
        <p className="mt-1 text-4xl font-extrabold">{euro(balance.amount)}</p>
        <div className="mt-5 flex h-3 gap-1 overflow-hidden rounded-full" aria-hidden="true">
          <span className="rounded-full bg-white" style={{ width: `${myShare}%` }} />
          <span className="flex-1 rounded-full bg-sage-300" />
        </div>
        <div className="mt-3 flex justify-between gap-3 text-sm">
          <span>
            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-white" />
            Πληρώσατε <strong>{euro(balance.mine)}</strong>
          </span>
          <span>
            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-sage-300" />
            Άλλος <strong>{euro(balance.other)}</strong>
          </span>
        </div>
        <p className="mt-3 text-xs text-brand-200">Τα εγκεκριμένα έξοδα μοιράζονται στη μέση.</p>
      </div>

      {byCategory.length > 0 && (
        <div className="space-y-3 rounded-[2rem] bg-white p-5">
          <h3 className="font-bold">Πού πήγαν</h3>
          {byCategory.map((c) => (
            <div key={c.key}>
              <div className="flex justify-between text-sm">
                <span className="font-semibold">{c.label}</span>
                <span>{euro(c.sum)}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-sand">
                <div className="h-2 rounded-full bg-sage-500" style={{ width: `${(c.sum / byCategory[0].sum) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}

      {!showForm && (
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="w-full rounded-2xl bg-brand-800 px-4 py-3.5 font-bold text-white hover:bg-brand-700"
        >
          + Προσθήκη εξόδου
        </button>
      )}

      {/* Add Expense Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-[2rem] bg-white p-5">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Περιγραφή</label>
            <input
              type="text"
              value={newExpense.description}
              onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
              placeholder="π.χ. Σχολικά είδη"
              className="w-full px-3 py-2 border border-stone-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Ποσό (€)</label>
            <input
              type="number"
              step="0.01"
              value={newExpense.amount}
              onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
              placeholder="0.00"
              className="w-full px-3 py-2 border border-stone-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Κατηγορία</label>
            <select
              value={newExpense.category}
              onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {Object.entries(CATEGORIES).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-brand-800 font-bold text-white rounded-2xl hover:bg-brand-700 disabled:bg-stone-400 transition"
            >
              {isSubmitting ? 'Αποθήκευση...' : 'Αποθήκευση'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setNewExpense({ description: '', amount: '', category: 'Other' });
              }}
              className="flex-1 px-4 py-2 border border-stone-300 text-stone-700 rounded-2xl hover:bg-stone-50 transition"
            >
              Ακύρωση
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        <h3 className="px-1 font-bold">Ιστορικό</h3>

        {isLoading ? (
          <p className="py-8 text-center text-stone-500">Φόρτωση...</p>
        ) : expenses.length === 0 ? (
          <p className="py-8 text-center text-stone-500">Δεν υπάρχουν έξοδα ακόμη</p>
        ) : (
          expenses.map((expense) => {
            const Icon = (CATEGORIES[expense.category] ?? CATEGORIES.Other).Icon;
            return (
              <div key={expense.id} className="rounded-3xl bg-white p-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-sand">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{expense.description}</span>
                    <span className="block text-xs text-stone-500">
                      {expense.paid_by_id === currentUserId ? 'Εσείς' : 'Άλλος γονέας'} ·{' '}
                      {new Date(expense.created_at).toLocaleDateString('el-GR')}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-extrabold">{euro(expense.amount)}</span>
                    <span
                      className={`text-xs font-semibold ${
                        expense.status === 'approved'
                          ? 'text-sage-700'
                          : expense.status === 'rejected'
                            ? 'text-red-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {expense.status === 'approved' ? 'Εγκρίθηκε' : expense.status === 'rejected' ? 'Απορρίφθηκε' : 'Εκκρεμεί'}
                    </span>
                  </span>
                </div>

                {expense.status === 'pending' && expense.paid_by_id !== currentUserId && (
                  <div className="mt-3 flex gap-2">
                    <button type="button" onClick={() => handleApprove(expense.id)} className="flex-1 rounded-xl bg-brand-800 py-2 text-sm font-bold text-white">
                      Έγκριση
                    </button>
                    <button type="button" onClick={() => handleReject(expense.id)} className="flex-1 rounded-xl border border-stone-300 py-2 text-sm font-bold">
                      Απόρριψη
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

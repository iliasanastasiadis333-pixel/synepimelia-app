'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paid_by_id: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  approved_by_id?: string;
  notes?: string;
}

const CATEGORIES = {
  Education: { label: 'Εκπαίδευση' },
  Healthcare: { label: 'Υγεία' },
  Activities: { label: 'Δραστηριότητες' },
  Clothing: { label: 'Ένδυση' },
  Food: { label: 'Τροφή' },
  Other: { label: 'Άλλα' },
};

export function ExpenseTracker({ caseId }: { caseId: string }) {
  const [isDemoMode] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true'
  );

  // Το id του συνδεδεμένου χρήστη (στη δοκιμαστική λειτουργία: η «Μαμά» του demo).
  const [currentUserId, setCurrentUserId] = useState(() =>
    isDemoMode ? '00000000-0000-0000-0000-000000000001' : ''
  );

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

      // Demo Mode: Use mock data
      if (isDemoMode) {
        setExpenses([
          {
            id: 'demo-1',
            description: 'Σχολικά είδη και φροντιστήριο',
            amount: 120.50,
            category: 'Education',
            paid_by_id: '00000000-0000-0000-0000-000000000002',
            status: 'approved',
            created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
            approved_by_id: '00000000-0000-0000-0000-000000000001',
          },
          {
            id: 'demo-2',
            description: 'Γιατρικές εξετάσεις',
            amount: 85.00,
            category: 'Healthcare',
            paid_by_id: '00000000-0000-0000-0000-000000000001',
            status: 'approved',
            created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
            approved_by_id: '00000000-0000-0000-0000-000000000002',
          },
        ]);
        setError(null);
        setIsLoading(false);
        return;
      }

      const { data, error: err } = await supabase
        .from('expenses')
        .select('*')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false });

      if (err) throw err;
      setExpenses(data || []);
    } catch (err) {
      console.error('Σφάλμα φόρτωσης εξόδων:', err);
      setError('Αποτυχία φόρτωσης εξόδων');
    } finally {
      setIsLoading(false);
    }
  };

  // Υπολογισμός υπολοίπου: τα εγκεκριμένα έξοδα μοιράζονται στη μέση.
  const calculateBalance = () => {
    let mine = 0;
    let other = 0;

    expenses.forEach((exp) => {
      if (exp.status !== 'approved') return;
      if (exp.paid_by_id === currentUserId) mine += Number(exp.amount);
      else other += Number(exp.amount);
    });

    const difference = (mine - other) / 2;
    return {
      mine,
      other,
      amount: Math.abs(difference),
      label:
        difference > 0 ? 'Σας οφείλει ο άλλος γονέας' : difference < 0 ? 'Οφείλετε στον άλλο γονέα' : 'Δεν υπάρχει οφειλή',
    };
  };

  const balance = calculateBalance();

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
    <div className="space-y-6">
      {/* Balance Widget */}
      <div className="bg-brand-800 rounded-2xl shadow-lg p-6 text-white">
        <div className="flex justify-between items-start mb-4">
          <div>
            <p className="text-sm opacity-90 mb-1">Υπόλοιπο</p>
            <p className="text-3xl font-bold">€{balance.amount.toFixed(2)}</p>
            <p className="text-sm opacity-75 mt-2">{balance.label}</p>
            <p className="text-xs opacity-60">Με τα έξοδα μοιρασμένα στη μέση</p>
          </div>
          <div className="text-right">
            <p className="text-xs opacity-75">Πληρώσατε: €{balance.mine.toFixed(2)}</p>
            <p className="text-xs opacity-75">Ο άλλος γονέας: €{balance.other.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {error}
        </div>
      )}

      {/* Add Expense Button */}
      {!showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full px-4 py-3 bg-brand-600 text-white rounded-lg font-medium hover:bg-brand-700 transition"
        >
          + Προσθήκη Εξόδου
        </button>
      )}

      {/* Add Expense Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 p-4 bg-stone-50 rounded-lg border border-stone-200">
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Περιγραφή</label>
            <input
              type="text"
              value={newExpense.description}
              onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
              placeholder="π.χ. Σχολικά είδη"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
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
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">Κατηγορία</label>
            <select
              value={newExpense.category}
              onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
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
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-stone-400 transition"
            >
              {isSubmitting ? 'Αποθήκευση...' : 'Αποθήκευση'}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setNewExpense({ description: '', amount: '', category: 'Other' });
              }}
              className="flex-1 px-4 py-2 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 transition"
            >
              Ακύρωση
            </button>
          </div>
        </form>
      )}

      {/* Expenses List */}
      <div className="space-y-3">
        <h3 className="font-bold text-stone-900">Ιστορικό εξόδων</h3>

        {isLoading ? (
          <div className="text-center py-8 text-stone-500">Φόρτωση...</div>
        ) : expenses.length === 0 ? (
          <div className="text-center py-8 text-stone-500">Δεν υπάρχουν έξοδα ακόμα</div>
        ) : (
          expenses.map((expense) => (
            <div key={expense.id} className="p-4 bg-white border border-stone-200 rounded-lg hover:shadow-md transition">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <p className="font-semibold text-stone-900">{expense.description}</p>
                  <p className="text-xs text-stone-600">
                    {new Date(expense.created_at).toLocaleDateString('el-GR')}
                  </p>
                </div>
                <p className="text-lg font-bold text-stone-900">€{expense.amount.toFixed(2)}</p>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  expense.status === 'approved' ? 'bg-green-100 text-green-800' :
                  expense.status === 'rejected' ? 'bg-red-100 text-red-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {expense.status === 'approved' ? 'Εγκρίθηκε' :
                   expense.status === 'rejected' ? 'Απορρίφθηκε' :
                   'Εκκρεμεί'}
                </span>

                {expense.status === 'pending' && expense.paid_by_id !== currentUserId && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleApprove(expense.id)}
                      className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded hover:bg-green-200 transition"
                    >
                      Έγκριση
                    </button>
                    <button
                      onClick={() => handleReject(expense.id)}
                      className="px-3 py-1 bg-red-100 text-red-700 text-xs rounded hover:bg-red-200 transition"
                    >
                      Απόρριψη
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

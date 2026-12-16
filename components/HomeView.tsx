'use client';

import { ArrowLeftRight, ChevronRight, MessageCircle, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { authHeaders } from '@/lib/authHeaders';
import { Custody, custodyParent, EMPTY_CUSTODY, loadCustody, parentLabel, parentTone } from '@/lib/custody';
import { DEMO_MOM, demoMessages } from '@/lib/demo';
import { balance, euro, Expense, loadExpenses } from '@/lib/expenses';
import { supabase } from '@/lib/supabaseClient';

export type HomeTarget = 'calendar' | 'swaps' | 'expenses' | 'messages';

const addDays = (date: Date, n: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);

// Η αρχική οθόνη: ό,τι χρειάζεται ένας γονέας με μια ματιά.
export function HomeView({ caseId, isDemoMode, onOpen }: { caseId: string; isDemoMode: boolean; onOpen: (t: HomeTarget) => void }) {
  const [custody, setCustody] = useState<Custody>(EMPTY_CUSTODY);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [userId, setUserId] = useState('');
  const [pending, setPending] = useState(0);
  const [lastMessage, setLastMessage] = useState('');

  useEffect(() => {
    // Κάθε κάρτα φορτώνει χωριστά: αν αποτύχει μία, οι άλλες εμφανίζονται κανονικά.
    loadCustody(caseId, isDemoMode).then(setCustody).catch(console.error);
    loadExpenses(caseId, isDemoMode).then(setExpenses).catch(console.error);

    const loadRest = async () => {
      if (isDemoMode) {
        setUserId(DEMO_MOM);
        setPending(1);
        setLastMessage(demoMessages().at(-1)!.content);
        return;
      }
      const { data } = await supabase.auth.getUser();
      setUserId(data.user?.id ?? '');

      const res = await fetch(`/api/calendar/swap-request?caseId=${caseId}`, { headers: await authHeaders() });
      if (res.ok) {
        const body = await res.json();
        setPending(
          body.requests.filter((r: { status: string; requested_by_id: string }) => r.status === 'pending' && r.requested_by_id !== body.me).length
        );
      }

      const { data: messages } = await supabase
        .from('messages')
        .select('content')
        .eq('case_id', caseId)
        .order('created_at', { ascending: false })
        .limit(1);
      setLastMessage(messages?.[0]?.content ?? '');
    };
    loadRest().catch(console.error);
  }, [caseId, isDemoMode]);

  const today = new Date();
  const todayParent = custodyParent(custody, today);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const change = Array.from({ length: 31 }, (_, i) => addDays(today, i + 1)).find(
    (d) => custodyParent(custody, d) && custodyParent(custody, d) !== todayParent
  );
  const b = balance(expenses, userId);

  const row = (target: HomeTarget, Icon: typeof Wallet, title: string, text: string, badge?: string) => (
    <button
      type="button"
      onClick={() => onOpen(target)}
      className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-[0_12px_30px_-22px_rgb(21_34_56/0.45)] transition hover:-translate-y-0.5"
    >
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-sage-100 text-sage-800">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block truncate text-sm text-stone-600">{text}</span>
      </span>
      {badge && <span className="rounded-full bg-brand-800 px-2.5 py-1 text-xs font-bold text-white">{badge}</span>}
      <ChevronRight className="h-5 w-5 flex-none text-stone-400" aria-hidden="true" />
    </button>
  );

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm font-semibold text-stone-500 first-letter:uppercase">
        {today.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>

      <button
        type="button"
        onClick={() => onOpen('calendar')}
        className="block w-full rounded-[2rem] bg-white p-5 text-left shadow-[0_18px_40px_-26px_rgb(21_34_56/0.5)]"
      >
        <span className="block text-sm font-semibold text-stone-500">Σήμερα το παιδί είναι με</span>
        <span className="mt-1 block text-3xl font-extrabold">
          {todayParent ? parentLabel(custody, todayParent) : 'Δεν έχει οριστεί'}
        </span>
        <span className="mt-1 block text-sm text-stone-600">
          {!todayParent
            ? 'Ορίστε το εβδομαδιαίο πρόγραμμα στο Ημερολόγιο.'
            : change
              ? `Επόμενη αλλαγή: ${change.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'numeric' })}`
              : ''}
        </span>
        <span className="mt-4 grid grid-cols-7 gap-1.5">
          {week.map((d, i) => {
            const parent = custodyParent(custody, d);
            return (
              <span key={i} className="text-center">
                <span className="block text-xs font-semibold text-stone-500">
                  {d.toLocaleDateString('el-GR', { weekday: 'short' }).slice(0, 2)}
                </span>
                <span
                  className={`mt-1 flex h-10 items-center justify-center rounded-xl text-sm font-bold ${
                    parent ? parentTone(custody, parent) : 'bg-sand text-stone-500'
                  } ${i === 0 ? 'ring-2 ring-ink ring-offset-2' : ''}`}
                >
                  {d.getDate()}
                </span>
              </span>
            );
          })}
        </span>
      </button>

      {row('swaps', ArrowLeftRight, 'Αιτήματα ανταλλαγής', pending ? 'Περιμένουν την απάντησή σας' : 'Δεν εκκρεμεί κάτι', pending ? String(pending) : undefined)}
      {row('expenses', Wallet, euro(b.amount), b.label)}
      {row('messages', MessageCircle, 'Μηνύματα', lastMessage || 'Δεν υπάρχουν μηνύματα ακόμη')}
    </div>
  );
}

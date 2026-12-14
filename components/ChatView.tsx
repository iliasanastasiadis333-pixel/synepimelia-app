'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

type ChatMessage = {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  flag_tone: boolean | null;
};

// Λίστα μηνυμάτων σε μορφή συνομιλίας. Τα μηνύματα διαβάζονται απευθείας από
// τη βάση· το RLS επιτρέπει να τα βλέπουν μόνο τα μέλη της υπόθεσης.
export function ChatView({ caseId, isDemoMode }: { caseId: string; isDemoMode: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const [hasOtherParent, setHasOtherParent] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [notice, setNotice] = useState('');

  // Αναφορά και αποκλεισμός γίνονται στον server, με το token του χρήστη.
  const safetyRequest = useCallback(
    async (action?: Record<string, string>) => {
      const { data } = await supabase.auth.getSession();
      const headers = { Authorization: `Bearer ${data.session?.access_token}` };
      return action
        ? fetch('/api/chat/safety', {
            method: 'POST',
            headers: { ...headers, 'Content-Type': 'application/json' },
            body: JSON.stringify({ case_id: caseId, ...action }),
          })
        : fetch(`/api/chat/safety?case_id=${encodeURIComponent(caseId)}`, { headers });
    },
    [caseId]
  );

  const loadSafety = useCallback(async () => {
    if (isDemoMode) return;
    const res = await safetyRequest();
    if (!res.ok) return;
    const body = await res.json();
    setHasOtherParent(body.hasOtherParent);
    setBlocked(body.blocked);
  }, [isDemoMode, safetyRequest]);

  useEffect(() => {
    loadSafety();
  }, [loadSafety]);

  const runSafetyAction = async (action: Record<string, string>, done: string) => {
    setNotice('');
    const res = await safetyRequest(action);
    const body = await res.json().catch(() => ({}));
    setNotice(res.ok ? done : body.error || 'Η ενέργεια απέτυχε');
    await loadSafety();
  };

  const toggleBlock = () => {
    if (blocked) {
      runSafetyAction({ action: 'unblock' }, 'Ο αποκλεισμός άρθηκε.');
      return;
    }
    if (window.confirm('Να αποκλειστεί ο άλλος γονέας; Δεν θα μπορεί να σας στέλνει μηνύματα μέχρι να άρετε τον αποκλεισμό.')) {
      runSafetyAction({ action: 'block' }, 'Ο άλλος γονέας αποκλείστηκε.');
    }
  };

  const reportMessage = (messageId: string) => {
    const reason = window.prompt('Γιατί αναφέρετε αυτό το μήνυμα;');
    if (!reason?.trim()) return;
    runSafetyAction(
      { action: 'report', message_id: messageId, reason },
      'Η αναφορά στάλθηκε. Θα την εξετάσουμε.'
    );
  };

  const load = useCallback(async () => {
    if (isDemoMode) {
      setLoading(false);
      return;
    }

    const { data: userData } = await supabase.auth.getUser();
    setMyId(userData.user?.id ?? null);

    const { data, error } = await supabase
      .from('messages')
      .select('id, content, sender_id, created_at, flag_tone')
      .eq('case_id', caseId)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) {
      setLoadError(error.message);
    } else {
      setMessages((data ?? []) as ChatMessage[]);
      setLoadError('');
    }
    setLoading(false);
  }, [caseId, isDemoMode]);

  useEffect(() => {
    load();
    // Ανανέωση κάθε 15 δευτερόλεπτα ώστε να εμφανίζονται και τα μηνύματα του άλλου γονιού.
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  if (isDemoMode) {
    return (
      <div className="p-4 rounded-xl bg-coral-50 text-coral-800 text-sm">
        Στη δοκιμαστική λειτουργία δεν αποθηκεύονται μηνύματα.
      </div>
    );
  }

  if (loading) {
    return <p className="text-sm text-stone-500">Φόρτωση μηνυμάτων...</p>;
  }

  if (loadError) {
    return (
      <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
        Δεν φορτώθηκαν τα μηνύματα: {loadError}
      </div>
    );
  }

  const safetyBar = (
    <>
      {hasOtherParent && (
        <div className="flex justify-end">
          <button type="button" onClick={toggleBlock} className="text-xs text-stone-600 underline hover:text-red-700">
            {blocked ? 'Άρση αποκλεισμού' : 'Αποκλεισμός άλλου γονέα'}
          </button>
        </div>
      )}
      {notice && <p className="text-sm text-stone-700 bg-stone-100 rounded-lg p-2">{notice}</p>}
    </>
  );

  if (messages.length === 0) {
    return (
      <div className="space-y-2">
        {safetyBar}
        <p className="text-sm text-stone-500 text-center py-8">Δεν υπάρχουν μηνύματα ακόμη.</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
    {safetyBar}
    <div className="space-y-3 max-h-[55vh] md:max-h-[480px] overflow-y-auto p-3 bg-stone-50 rounded-xl">
      {messages.map((m) => {
        const mine = m.sender_id === myId;
        return (
          <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[80%] px-4 py-2 rounded-2xl text-sm shadow-sm ${
                mine ? 'bg-brand-600 text-white rounded-br-sm' : 'bg-white text-stone-900 rounded-bl-sm'
              }`}
            >
              <p className="whitespace-pre-wrap break-words">{m.content}</p>
              <div className={`mt-1 text-[11px] ${mine ? 'text-brand-100' : 'text-stone-500'}`}>
                {new Date(m.created_at).toLocaleString('el-GR', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
                {m.flag_tone ? ' · επισημάνθηκε ο τόνος' : ''}
                {!mine && (
                  <button type="button" onClick={() => reportMessage(m.id)} className="ml-2 underline hover:text-red-700">
                    Αναφορά
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })}
      <div ref={bottomRef} />
    </div>
    </div>
  );
}

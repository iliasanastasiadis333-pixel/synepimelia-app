'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { MessageForm } from '@/components/MessageForm';
import { DEMO_MOM, demoMessages } from '@/lib/demo';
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
      setMyId(DEMO_MOM);
      setMessages(demoMessages());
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
    if (isDemoMode) return;
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load, isDemoMode]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  // Στο demo το μήνυμα μένει μόνο στην οθόνη.
  const handleSent = (content: string) => {
    if (!isDemoMode) {
      load();
      return;
    }
    setMessages((list) => [
      ...list,
      { id: `demo-${list.length}`, content, sender_id: DEMO_MOM, created_at: new Date().toISOString(), flag_tone: false },
    ]);
  };

  const dayLabel = (iso: string) => {
    const date = new Date(iso);
    if (date.toDateString() === new Date().toDateString()) return 'Σήμερα';
    return date.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <div className="flex h-[calc(100dvh-11rem)] flex-col">
      <div className="flex items-center justify-between gap-3 pb-2">
        <p className="text-sm font-semibold text-stone-500">Κοινό νήμα των δύο γονέων</p>
        {hasOtherParent && (
          <button type="button" onClick={toggleBlock} className="text-xs text-stone-500 underline hover:text-red-700">
            {blocked ? 'Άρση αποκλεισμού' : 'Αποκλεισμός'}
          </button>
        )}
      </div>
      {notice && <p className="mb-2 rounded-2xl bg-sand p-2 text-sm">{notice}</p>}

      <div className="flex-1 space-y-1.5 overflow-y-auto py-2">
        {loading ? (
          <p className="py-10 text-center text-sm text-stone-500">Φόρτωση μηνυμάτων...</p>
        ) : loadError ? (
          <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">Δεν φορτώθηκαν τα μηνύματα: {loadError}</p>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-500">Δεν υπάρχουν μηνύματα ακόμη. Γράψτε το πρώτο.</p>
        ) : (
          messages.map((m, i) => {
            const mine = m.sender_id === myId;
            const newDay = i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <p className="mx-auto w-fit rounded-full bg-sand px-3 py-1 text-xs font-semibold text-stone-600 first-letter:uppercase">
                    {dayLabel(m.created_at)}
                  </p>
                )}
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-3xl px-4 py-2.5 ${
                      mine ? 'rounded-br-md bg-brand-800 text-white' : 'rounded-bl-md bg-white shadow-sm'
                    }`}
                  >
                    <p className="break-words whitespace-pre-wrap">{m.content}</p>
                    <p className={`mt-0.5 text-right text-[11px] ${mine ? 'text-brand-200' : 'text-stone-500'}`}>
                      {m.flag_tone ? 'επισημάνθηκε ο τόνος · ' : ''}
                      {new Date(m.created_at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                {!mine && !isDemoMode && (
                  <button type="button" onClick={() => reportMessage(m.id)} className="ml-3 text-[11px] text-stone-400 underline hover:text-red-700">
                    Αναφορά
                  </button>
                )}
              </Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="pt-2">
        <MessageForm caseId={caseId} onSent={handleSent} />
      </div>
    </div>
  );
}

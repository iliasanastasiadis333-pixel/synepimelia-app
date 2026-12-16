'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { MessageForm } from '@/components/MessageForm';
import { Button } from '@/components/ui/Button';
import { TextAreaField } from '@/components/ui/Field';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { DEMO_MOM, demoMessages } from '@/lib/demo';
import { greekError } from '@/lib/errors';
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
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const [confirmBlock, setConfirmBlock] = useState(false);
  const [reportId, setReportId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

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
    setNotice(null);
    const res = await safetyRequest(action);
    const body = await res.json().catch(() => ({}));
    setNotice(res.ok ? { tone: 'success', text: done } : { tone: 'error', text: greekError(body.error, 'Η ενέργεια απέτυχε') });
    await loadSafety();
  };

  const toggleBlock = () => {
    if (blocked) {
      runSafetyAction({ action: 'unblock' }, 'Ο αποκλεισμός άρθηκε.');
      return;
    }
    setConfirmBlock(true);
  };

  const closeReport = () => {
    setReportId(null);
    setReason('');
  };

  const sendReport = () => {
    if (!reportId || !reason.trim()) return;
    runSafetyAction({ action: 'report', message_id: reportId, reason }, 'Η αναφορά στάλθηκε. Θα την εξετάσουμε.');
    closeReport();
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
      setLoadError(greekError(error.message, 'Δεν φορτώθηκαν τα μηνύματα.'));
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
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      <div className="flex min-h-10 items-center justify-between gap-3 border-b border-line pb-2">
        <p className="text-sm text-muted">Κοινό νήμα των δύο γονέων</p>
        {hasOtherParent && (
          <Button variant="text" size="sm" onClick={toggleBlock}>
            {blocked ? 'Άρση αποκλεισμού' : 'Αποκλεισμός'}
          </Button>
        )}
      </div>
      {notice && (
        <div className="mt-2">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}

      <div className="flex-1 space-y-1.5 overflow-y-auto py-3">
        {loading ? (
          <SkeletonList />
        ) : loadError ? (
          <Notice tone="error">{loadError}</Notice>
        ) : messages.length === 0 ? (
          <EmptyState title="Δεν υπάρχουν μηνύματα ακόμη" text="Γράψτε το πρώτο." />
        ) : (
          messages.map((m, i) => {
            const mine = m.sender_id === myId;
            const newDay = i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
            return (
              <Fragment key={m.id}>
                {newDay && <p className="py-2 text-center text-xs font-semibold text-muted first-letter:uppercase">{dayLabel(m.created_at)}</p>}
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-2.5 ${
                      mine ? 'rounded-br-md bg-ink text-white' : 'rounded-bl-md border border-line bg-white'
                    }`}
                  >
                    <p className="break-words whitespace-pre-wrap">{m.content}</p>
                    <p className={`mt-0.5 text-right text-xs tabular-nums ${mine ? 'text-brand-200' : 'text-muted'}`}>
                      {m.flag_tone ? 'επισημάνθηκε ο τόνος · ' : ''}
                      {new Date(m.created_at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
                    </p>
                  </div>
                </div>
                {!mine && !isDemoMode && (
                  <button type="button" onClick={() => setReportId(m.id)} className="px-3 py-1 text-xs text-muted underline hover:text-danger">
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

      <ConfirmSheet
        open={confirmBlock}
        title="Να αποκλειστεί ο άλλος γονέας;"
        message="Δεν θα μπορεί να σας στέλνει μηνύματα μέχρι να άρετε τον αποκλεισμό."
        confirmLabel="Αποκλεισμός"
        danger
        onClose={() => setConfirmBlock(false)}
        onConfirm={() => runSafetyAction({ action: 'block' }, 'Ο άλλος γονέας αποκλείστηκε.')}
      />

      <Sheet open={reportId !== null} title="Αναφορά μηνύματος" onClose={closeReport}>
        <TextAreaField label="Γιατί αναφέρετε αυτό το μήνυμα;" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} />
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={closeReport}>
            Ακύρωση
          </Button>
          <Button className="flex-1" onClick={sendReport} disabled={!reason.trim()}>
            Αποστολή
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

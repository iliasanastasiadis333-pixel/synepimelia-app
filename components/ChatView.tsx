'use client';

import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { Attachment } from '@/components/chat/Attachment';
import { MessageForm, type Sent } from '@/components/MessageForm';
import { Button } from '@/components/ui/Button';
import { TextAreaField } from '@/components/ui/Field';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { ConfirmSheet, Sheet } from '@/components/ui/Sheet';
import { authHeaders } from '@/lib/authHeaders';
import { DEMO_MOM, demoMessages } from '@/lib/demo';
import { greekError } from '@/lib/errors';
import { supabase } from '@/lib/supabaseClient';

type ChatMessage = {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  flag_tone: boolean | null;
  attachment_type?: 'image' | 'audio' | null;
};

// Οι σύνδεσμοι των αρχείων λήγουν σε μία ώρα· τους ανανεώνουμε λίγο νωρίτερα.
const URL_LIFETIME = 50 * 60 * 1000;

// Πόσα μηνύματα φορτώνονται κάθε φορά.
const PAGE = 200;

// Λίστα μηνυμάτων σε μορφή συνομιλίας. Τα μηνύματα διαβάζονται απευθείας από
// τη βάση· το RLS επιτρέπει να τα βλέπουν μόνο τα μέλη της υπόθεσης.
export function ChatView({ caseId, isDemoMode, typing = false }: { caseId: string; isDemoMode: boolean; typing?: boolean }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [shown, setShown] = useState(PAGE);
  const [hasOlder, setHasOlder] = useState(false);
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
  const [files, setFiles] = useState<Record<string, { url: string; at: number }>>({});
  const fetched = useRef(new Map<string, number>());

  const loadFiles = useCallback(
    async (list: ChatMessage[]) => {
      const now = Date.now();
      const ids = list.filter((m) => m.attachment_type && now - (fetched.current.get(m.id) ?? 0) > URL_LIFETIME).map((m) => m.id);
      for (let i = 0; i < ids.length; i += 100) {
        const batch = ids.slice(i, i + 100);
        const res = await fetch(`/api/messages/attachment?case_id=${encodeURIComponent(caseId)}&ids=${batch.join(',')}`, {
          headers: await authHeaders(),
        });
        if (!res.ok) return;
        const { urls } = (await res.json()) as { urls: Record<string, string> };
        for (const id of Object.keys(urls)) fetched.current.set(id, now);
        setFiles((current) => ({ ...current, ...Object.fromEntries(Object.entries(urls).map(([id, url]) => [id, { url, at: now }])) }));
      }
    },
    [caseId]
  );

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
      .select('*')
      .eq('case_id', caseId)
      // Τα πιο πρόσφατα πρώτα, και ένα παραπάνω για να ξέρουμε αν υπάρχουν παλαιότερα.
      .order('created_at', { ascending: false })
      .limit(shown + 1);

    if (error) {
      setLoadError(greekError(error.message, 'Δεν φορτώθηκαν τα μηνύματα.'));
    } else {
      const newest = (data ?? []) as ChatMessage[];
      setHasOlder(newest.length > shown);
      const page = newest.slice(0, shown).reverse();
      setMessages(page);
      setLoadError('');
      loadFiles(page).catch(console.error);
    }
    setLoading(false);
  }, [caseId, isDemoMode, shown, loadFiles]);

  useEffect(() => {
    load();
    if (isDemoMode) return;
    // Η βάση ειδοποιεί αμέσως για κάθε νέο μήνυμα (Supabase Realtime, με το ίδιο RLS).
    // Ξαναφορτώνουμε και όταν ανοίγει η σύνδεση ή επιστρέφει ο χρήστης στην εφαρμογή,
    // για όσα ήρθαν στο μεταξύ. Η ανανέωση ανά 15 δευτερόλεπτα μένει ως εφεδρεία.
    const channel = supabase
      .channel(`messages:${caseId}:${Date.now()}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `case_id=eq.${caseId}` }, () => load())
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') load();
      });
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    const interval = setInterval(load, 15000);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      supabase.removeChannel(channel);
    };
  }, [load, isDemoMode, caseId]);

  // Κατεβαίνουμε κάτω μόνο όταν αλλάζει το τελευταίο μήνυμα, όχι όταν φορτώνουν παλαιότερα.
  const lastId = messages.at(-1)?.id;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [lastId]);

  // Όταν ανοίγει ή κλείνει το πληκτρολόγιο, το τελευταίο μήνυμα μένει στην οθόνη.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [typing]);

  // Στο demo το μήνυμα μένει μόνο στην οθόνη.
  const handleSent = ({ content, type, url }: Sent) => {
    if (!isDemoMode) {
      load();
      return;
    }
    const id = `demo-${Date.now()}`;
    if (url) setFiles((current) => ({ ...current, [id]: { url, at: Date.now() } }));
    setMessages((list) => [
      ...list,
      { id, content, sender_id: DEMO_MOM, created_at: new Date().toISOString(), flag_tone: false, attachment_type: type },
    ]);
  };

  const dayLabel = (iso: string) => {
    const date = new Date(iso);
    if (date.toDateString() === new Date().toDateString()) return 'Σήμερα';
    return date.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={`${typing ? 'hidden' : 'flex'} min-h-10 flex-none items-center justify-between gap-3 border-b border-line px-4 pb-1`}>
        <p className="text-sm text-muted">Κοινό νήμα των δύο γονέων</p>
        {hasOtherParent && (
          <Button variant="text" size="sm" onClick={toggleBlock}>
            {blocked ? 'Άρση αποκλεισμού' : 'Αποκλεισμός'}
          </Button>
        )}
      </div>
      <div className="chat-wallpaper flex min-h-0 flex-1 flex-col">
      {notice && (
        <div className="mx-3 mt-2">
          <Notice tone={notice.tone}>{notice.text}</Notice>
        </div>
      )}

      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-3">
        {hasOlder && !loadError && (
          <div className="flex justify-center">
            <Button variant="secondary" size="sm" onClick={() => setShown((n) => n + PAGE)}>
              Παλαιότερα μηνύματα
            </Button>
          </div>
        )}
        {loading ? (
          <SkeletonList />
        ) : loadError ? (
          <Notice tone="error">{loadError}</Notice>
        ) : messages.length === 0 ? (
          <div className="rounded-2xl bg-white shadow-sm">
            <EmptyState title="Δεν υπάρχουν μηνύματα ακόμη" text="Γράψτε το πρώτο." />
          </div>
        ) : (
          messages.map((m, i) => {
            const mine = m.sender_id === myId;
            const newDay = i === 0 || dayLabel(messages[i - 1].created_at) !== dayLabel(m.created_at);
            return (
              <Fragment key={m.id}>
                {newDay && (
                  <div className="flex justify-center py-2">
                    <p className="rounded-lg bg-white px-3 py-1 text-xs font-semibold text-muted shadow-sm first-letter:uppercase">{dayLabel(m.created_at)}</p>
                  </div>
                )}
                <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[82%] rounded-2xl shadow-sm ${m.attachment_type === 'image' ? 'p-1.5' : 'px-3 py-2'} ${
                      mine ? 'rounded-br-sm bg-ink text-white' : 'rounded-bl-sm bg-white'
                    }`}
                  >
                    {m.attachment_type ? (
                      <Attachment type={m.attachment_type} url={files[m.id]?.url} label={m.content} />
                    ) : (
                      <p className="break-words whitespace-pre-wrap">{m.content}</p>
                    )}
                    <p className={`mt-0.5 text-right text-xs tabular-nums ${mine ? 'text-brand-200' : 'text-muted'}`}>
                      {m.flag_tone ? 'επισημάνθηκε ο τόνος · ' : ''}
                      {new Date(m.created_at).toLocaleTimeString('el-GR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })}
                    </p>
                  </div>
                </div>
                {!mine && !isDemoMode && (
                  <button type="button" onClick={() => setReportId(m.id)} className="ml-1 rounded-md bg-white/70 px-2 py-0.5 text-xs text-muted underline hover:text-danger">
                    Αναφορά
                  </button>
                )}
              </Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <div className="flex-none px-2 pt-1 pb-2">
        <MessageForm caseId={caseId} onSent={handleSent} />
      </div>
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

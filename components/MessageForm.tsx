'use client';

import { Camera, ImagePlus, Mic, SendHorizontal, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useVoiceRecorder } from '@/components/chat/useVoiceRecorder';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { authHeaders } from '@/lib/authHeaders';
import { isDemo } from '@/lib/demo';
import { greekError } from '@/lib/errors';
import { clock, shrinkPhoto } from '@/lib/media';

interface ToneRejection {
  tone: 'negative' | 'concerning';
  score: number;
  flags: string[];
  suggested_alternative: string;
  can_force_send: boolean;
  originalContent: string;
}

export interface Sent {
  content: string;
  type?: 'image' | 'audio';
  url?: string; // μόνο στο demo: το αρχείο μένει στη συσκευή
}

// Αρχείο που περιμένει να το δει ο χρήστης πριν το στείλει.
interface Draft {
  type: 'image' | 'audio';
  blob: Blob;
  url: string;
  seconds: number;
}

const iconButton =
  'flex h-12 w-11 flex-none items-center justify-center rounded-full text-muted transition-colors hover:bg-sand disabled:opacity-50';
// Το στρογγυλό κουμπί δίπλα στο πεδίο. Το onMouseDown κρατά ανοιχτό το πληκτρολόγιο όταν το πατάμε.
const roundButton = 'h-12 w-12 flex-none rounded-full! px-0! shadow-sm';
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

export function MessageForm({ caseId, onSent }: { caseId: string; onSent: (sent: Sent) => void }) {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successWarning, setSuccessWarning] = useState<string | null>(null);
  const [isDemoMode] = useState(isDemo);
  const [rejection, setRejection] = useState<ToneRejection | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [draftError, setDraftError] = useState('');
  const cameraInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);
  const keptUrls = useRef(new Set<string>());

  const openDraft = (type: Draft['type'], blob: Blob, seconds = 0) => {
    setDraftError('');
    setDraft({ type, blob, seconds, url: URL.createObjectURL(blob) });
  };
  const voice = useVoiceRecorder((audio, seconds) => openDraft('audio', audio, seconds), setError);

  // Ο προσωρινός σύνδεσμος της προεπισκόπησης απελευθερώνεται μόλις κλείσει.
  useEffect(() => {
    if (!draft) return;
    const kept = keptUrls.current;
    return () => {
      if (!kept.has(draft.url)) URL.revokeObjectURL(draft.url);
    };
  }, [draft]);

  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // ώστε να μπορεί να ξαναεπιλεγεί το ίδιο αρχείο
    if (!file) return;
    setError(null);
    try {
      openDraft('image', await shrinkPhoto(file));
    } catch (err) {
      console.error(err);
      setError('Η φωτογραφία δεν άνοιξε. Δοκιμάστε άλλη.');
    }
  };

  const sendDraft = async () => {
    if (!draft) return;
    setIsLoading(true);
    setDraftError('');
    const content = draft.type === 'image' ? 'Φωτογραφία' : `Φωνητικό μήνυμα (${clock(draft.seconds)})`;
    try {
      if (isDemoMode) {
        keptUrls.current.add(draft.url);
        onSent({ content, type: draft.type, url: draft.url });
        setDraft(null);
        return;
      }

      const form = new FormData();
      form.set('case_id', caseId);
      form.set('file', draft.blob);
      form.set('seconds', String(draft.seconds));
      const { Authorization } = await authHeaders(); // το Content-Type το βάζει ο browser
      const response = await fetch('/api/messages/attachment', { method: 'POST', headers: { Authorization }, body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDraftError(greekError(data.error, 'Το αρχείο δεν στάλθηκε. Δοκιμάστε ξανά.'));
        return;
      }
      onSent({ content, type: draft.type });
      setDraft(null);
    } catch (err) {
      console.error(err);
      setDraftError('Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (messageContent: string, forceSend: boolean = false) => {
    setError(null);
    setSuccessWarning(null);
    setIsLoading(true);

    try {
      if (isDemoMode) {
        onSent({ content: messageContent.trim() });
        setContent('');
        return;
      }

      const response = await fetch('/api/messages/send', {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({
          case_id: caseId,
          content: messageContent.trim(),
          force_send: forceSend,
        }),
      });

      const data = await response.json();

      if (response.status === 422) {
        setRejection({
          tone: data.tone,
          score: data.score,
          flags: data.flags,
          suggested_alternative: data.suggested_alternative,
          can_force_send: data.can_force_send,
          originalContent: messageContent,
        });
        return;
      }

      if (!response.ok) {
        setError(greekError(data.error, 'Το μήνυμα δεν στάλθηκε. Δοκιμάστε ξανά.'));
        return;
      }

      onSent({ content: messageContent.trim() });
      setContent('');

      if (data.force_sent) {
        setSuccessWarning(data.warning);
      }

      setTimeout(() => setSuccessWarning(null), 5000);
    } catch (err) {
      setError('Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await handleSendMessage(content);
  };

  const handleApplySuggestion = () => {
    if (!rejection) return;
    setContent(rejection.suggested_alternative);
    setRejection(null);
  };

  const handleForceSend = async () => {
    if (!rejection) return;
    setRejection(null);
    await handleSendMessage(rejection.originalContent, true);
  };

  return (
    <div className="space-y-2">
      {successWarning && <Notice tone="warn">{successWarning}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {voice.recording ? (
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => voice.stop(true)} aria-label="Ακύρωση ηχογράφησης" className={`${iconButton} bg-white shadow-sm`}>
            <Trash2 className="h-5 w-5" aria-hidden="true" />
          </button>
          <p role="status" className="flex min-h-12 flex-1 items-center gap-2 rounded-full bg-white px-4 font-semibold tabular-nums shadow-sm">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" aria-hidden="true" />
            Ηχογράφηση {clock(voice.seconds)}
          </p>
          <Button onClick={() => voice.stop()} aria-label="Τέλος ηχογράφησης" className={roundButton}>
            <Square className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex items-end gap-1.5">
          <div className="flex min-w-0 flex-1 items-end rounded-3xl bg-white pr-1 shadow-sm focus-within:ring-2 focus-within:ring-brand-200">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Μήνυμα..."
              aria-label="Μήνυμα"
              readOnly={isLoading}
              rows={1}
              maxLength={5000}
              className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none bg-transparent py-3 pr-1 pl-4 text-base text-ink focus-visible:outline-none"
            />
            <button type="button" onClick={() => galleryInput.current?.click()} disabled={isLoading} aria-label="Επιλογή φωτογραφίας" className={iconButton}>
              <ImagePlus className="h-5 w-5" aria-hidden="true" />
            </button>
            {!content && (
              <button type="button" onClick={() => cameraInput.current?.click()} disabled={isLoading} aria-label="Λήψη φωτογραφίας" className={iconButton}>
                <Camera className="h-5 w-5" aria-hidden="true" />
              </button>
            )}
          </div>
          {content.trim() ? (
            <Button type="submit" onMouseDown={keepFocus} disabled={isLoading} aria-label="Αποστολή" className={roundButton}>
              <SendHorizontal className="h-5 w-5" aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={voice.start} disabled={isLoading} aria-label="Φωνητικό μήνυμα" className={roundButton}>
              <Mic className="h-5 w-5" aria-hidden="true" />
            </Button>
          )}
          <input ref={cameraInput} type="file" accept="image/*" capture="environment" onChange={pickPhoto} className="hidden" />
          <input ref={galleryInput} type="file" accept="image/*" onChange={pickPhoto} className="hidden" />
        </form>
      )}

      <Sheet open={!!draft} title={draft?.type === 'audio' ? 'Φωνητικό μήνυμα' : 'Αποστολή φωτογραφίας'} onClose={() => !isLoading && setDraft(null)}>
        {draft?.type === 'image' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={draft.url} alt="Προεπισκόπηση" className="mx-auto max-h-[50dvh] w-auto max-w-full rounded-lg" />
        )}
        {draft?.type === 'audio' && <audio controls src={draft.url} className="w-full" />}
        <p className="text-sm text-muted">Όπως όλα τα μηνύματα, δεν διαγράφεται αφού σταλεί.</p>
        {draftError && <Notice tone="error">{draftError}</Notice>}
        <div className="flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setDraft(null)} disabled={isLoading}>
            Ακύρωση
          </Button>
          <Button className="flex-1" onClick={sendDraft} disabled={isLoading}>
            {isLoading ? 'Αποστολή...' : 'Αποστολή'}
          </Button>
        </div>
      </Sheet>

      <Sheet open={!!rejection} title="Ο τόνος του μηνύματος είναι έντονος" onClose={() => setRejection(null)}>
        {rejection && (
          <>
            <p className="text-sm text-muted">Το μήνυμά σας έχει έντονο ή επιθετικό ύφος και θα καταγραφεί αρνητικά στο επίσημο ιστορικό της υπόθεσης.</p>

            <div className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">
              <p className="font-semibold">Ζητήματα που εντοπίστηκαν</p>
              <ul className="mt-1 list-inside list-disc">
                {rejection.flags.map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-sand px-4 py-3 text-sm">
              <p className="font-semibold">Προτεινόμενη αναδιατύπωση</p>
              <p className="mt-1">«{rejection.suggested_alternative}»</p>
            </div>

            <p className="text-xs text-muted">
              Σκορ τόνου: {(rejection.score * 100).toFixed(0)}% ({rejection.tone === 'concerning' ? 'Ανησυχητικό' : 'Αρνητικό'})
            </p>

            <div className="flex flex-col gap-2">
              <Button onClick={handleApplySuggestion}>Χρήση της πρότασης</Button>
              <Button variant="danger" onClick={handleForceSend}>
                Αποστολή όπως είναι
              </Button>
            </div>

            <p className="border-t border-line pt-3 text-xs text-muted">
              Αν επιλέξετε «Αποστολή όπως είναι», το μήνυμα θα αποθηκευτεί με επίσημη σήμανση του αρνητικού τόνου και θα εμφανιστεί στο
              δικαστικό ιστορικό.
            </p>
          </>
        )}
      </Sheet>
    </div>
  );
}

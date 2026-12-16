'use client';

import { SendHorizontal } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { controlClass } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { authHeaders } from '@/lib/authHeaders';
import { isDemo } from '@/lib/demo';
import { greekError } from '@/lib/errors';

interface ToneRejection {
  tone: 'negative' | 'concerning';
  score: number;
  flags: string[];
  suggested_alternative: string;
  can_force_send: boolean;
  originalContent: string;
}

export function MessageForm({ caseId, onSent }: { caseId: string; onSent: (content: string) => void }) {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successWarning, setSuccessWarning] = useState<string | null>(null);
  const [isDemoMode] = useState(isDemo);
  const [rejection, setRejection] = useState<ToneRejection | null>(null);

  const handleSendMessage = async (messageContent: string, forceSend: boolean = false) => {
    setError(null);
    setSuccessWarning(null);
    setIsLoading(true);

    try {
      if (isDemoMode) {
        onSent(messageContent.trim());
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

      onSent(messageContent.trim());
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

      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Μήνυμα..."
          aria-label="Μήνυμα"
          disabled={isLoading}
          rows={1}
          maxLength={5000}
          className={`${controlClass} field-sizing-content max-h-32 flex-1 resize-none`}
        />
        <Button type="submit" disabled={isLoading || !content.trim()} aria-label="Αποστολή" className="w-12 flex-none">
          <SendHorizontal className="h-5 w-5" aria-hidden="true" />
        </Button>
      </form>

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

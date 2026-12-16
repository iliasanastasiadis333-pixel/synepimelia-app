'use client';

import { SendHorizontal } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface ToneRejection {
  tone: 'negative' | 'concerning';
  score: number;
  flags: string[];
  suggested_alternative: string;
  can_force_send: boolean;
}

interface ModalState {
  isOpen: boolean;
  toneRejection: ToneRejection | null;
  originalContent: string;
}

export function MessageForm({ caseId, onSent }: { caseId: string; onSent: (content: string) => void }) {
  const [content, setContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successWarning, setSuccessWarning] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isDemoMode] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true'
  );
  const [modal, setModal] = useState<ModalState>({
    isOpen: false,
    toneRejection: null,
    originalContent: '',
  });

  // Get auth session token
  useEffect(() => {
    if (isDemoMode) {
      // In demo mode, use a dummy token
      setAccessToken('demo-token-12345');
      return;
    }

    const getSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        setAccessToken(data.session.access_token);
      }
    };
    getSession();
  }, [isDemoMode]);

  const handleSendMessage = async (
    messageContent: string,
    forceSend: boolean = false
  ) => {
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
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          case_id: caseId,
          content: messageContent.trim(),
          force_send: forceSend,
        }),
      });

      const data = await response.json();

      if (response.status === 422) {
        setModal({
          isOpen: true,
          toneRejection: {
            tone: data.tone,
            score: data.score,
            flags: data.flags,
            suggested_alternative: data.suggested_alternative,
            can_force_send: data.can_force_send,
          },
          originalContent: messageContent,
        });
        return;
      }

      if (!response.ok) {
        setError(data.error || 'Αποτυχία αποστολής μηνύματος');
        return;
      }

      onSent(messageContent.trim());
      setContent('');

      if (data.force_sent) {
        setSuccessWarning(data.warning);
      }

      setTimeout(() => setSuccessWarning(null), 5000);
    } catch (err) {
      setError('Σφάλμα δικτύου. Παρακαλώ προσπαθήστε ξανά.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim()) {
      setError('Το μήνυμα δεν μπορεί να είναι κενό');
      return;
    }

    if (!accessToken) {
      setError('Απαιτείται ταυτοποίηση');
      return;
    }

    await handleSendMessage(content);
  };

  const handleApplySuggestion = () => {
    if (modal.toneRejection) {
      setContent(modal.toneRejection.suggested_alternative);
      setModal({ isOpen: false, toneRejection: null, originalContent: '' });
    }
  };

  const handleForceSend = async () => {
    if (!modal.toneRejection) return;

    setModal({ isOpen: false, toneRejection: null, originalContent: '' });
    await handleSendMessage(modal.originalContent, true);
  };

  const closeModal = () => {
    setModal({ isOpen: false, toneRejection: null, originalContent: '' });
  };

  return (
    <div className="space-y-2">
      <form onSubmit={handleSubmit} className="flex items-end gap-2">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Μήνυμα..."
          aria-label="Μήνυμα"
          disabled={isLoading}
          rows={1}
          maxLength={5000}
          className="field-sizing-content max-h-32 min-h-12 flex-1 resize-none rounded-3xl border border-stone-300 bg-white px-5 py-3 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={isLoading || !content.trim()}
          aria-label="Αποστολή"
          className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-brand-800 text-white transition hover:bg-brand-700 disabled:bg-stone-300"
        >
          <SendHorizontal className="h-5 w-5" aria-hidden="true" />
        </button>
      </form>

      {/* Warning for force-sent messages */}
      {successWarning && (
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-lg text-orange-800">
          {successWarning}
        </div>
      )}

      {/* Generic error */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800">
          {error}
        </div>
      )}

      {/* Tone Rejection Modal */}
      {modal.isOpen && modal.toneRejection && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-lg w-full space-y-4 p-6">
            {/* Header */}
            <div className="space-y-2">
              <h2 className="text-lg font-bold text-red-700">
                Ο τόνος του μηνύματος είναι έντονος
              </h2>
              <p className="text-sm text-stone-700">
                Το μήνυμά σας έχει έντονο ή επιθετικό ύφος και θα καταγραφεί αρνητικά
                στο επίσημο ιστορικό της υπόθεσης.
              </p>
            </div>

            {/* Flags */}
            <div className="bg-red-50 border border-red-200 rounded-lg p-3">
              <p className="text-sm font-medium text-red-900 mb-2">Ζητήματα που εντοπίστηκαν:</p>
              <ul className="list-disc list-inside space-y-1 text-sm text-red-800">
                {modal.toneRejection.flags.map((flag, i) => (
                  <li key={i}>{flag}</li>
                ))}
              </ul>
            </div>

            {/* Suggested Alternative */}
            <div className="bg-brand-50 border border-brand-200 rounded-lg p-3 space-y-2">
              <p className="text-sm font-medium text-brand-900">Προτεινόμενη αναδιατύπωση:</p>
              <p className="text-sm text-brand-800 italic leading-relaxed">
                "{modal.toneRejection.suggested_alternative}"
              </p>
            </div>

            {/* Tone Score */}
            <div className="text-xs text-stone-600">
              Σκορ τόνου: {(modal.toneRejection.score * 100).toFixed(0)}%
              ({modal.toneRejection.tone === 'concerning' ? 'Ανησυχητικό' : 'Αρνητικό'})
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handleApplySuggestion}
                className="flex-1 px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg hover:bg-brand-700 transition"
              >
                Χρήση της πρότασης
              </button>
              <button
                type="button"
                onClick={handleForceSend}
                className="flex-1 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition"
              >
                Αποστολή όπως είναι
              </button>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-stone-500 border-t pt-3">
              Εάν επιλέξετε "Αποστολή όπως είναι", το μήνυμα θα αποθηκευτεί με επίσημη σήμανση
              του αρνητικού τόνου και θα εμφανιστεί στο δικαστικό ιστορικό.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

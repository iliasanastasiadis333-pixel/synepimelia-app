'use client';

import Link from 'next/link';
import { useState } from 'react';

// Η φόρμα της αρχικής για όσους θέλουν να δοκιμάσουν την εφαρμογή πριν ανοίξει σε όλους.
export function TesterSignup({ id }: { id?: string }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // κρυφό πεδίο για τα αυτόματα προγράμματα
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!consent) {
      setError('Τσεκάρετε πρώτα το πλαίσιο συμφωνίας εδώ κάτω.');
      return;
    }
    setState('sending');
    try {
      const response = await fetch('/api/tester-signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, consent, website }),
      });
      if (response.ok) {
        setState('done');
        return;
      }
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Δεν καταχωρίστηκε. Δοκιμάστε ξανά.');
    } catch {
      setError('Δεν υπάρχει σύνδεση. Δοκιμάστε ξανά.');
    }
    setState('idle');
  }

  return (
    <div id={id} data-signup className="scroll-mt-24 rounded-2xl bg-paper p-5 text-ink shadow-xl sm:p-6">
      <h3 className="text-xl font-bold">Δοκιμάστε την δωρεάν πριν βγει σε όλους</h3>

      {state === 'done' ? (
        <p role="status" className="mt-3 rounded-xl bg-ok-bg px-4 py-3 text-base font-medium text-ok">
          Ευχαριστούμε! Θα σας στείλουμε πρόσκληση στο email σας σύντομα.
        </p>
      ) : (
        <form onSubmit={submit} className="mt-2">
          <p className="text-sm text-muted">
            Γράψτε το email του Google λογαριασμού σας και θα σας στείλουμε πρόσκληση για να την εγκαταστήσετε από το Google Play.
          </p>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor="tester-email" className="sr-only">
              Email
            </label>
            <input
              id="tester-email"
              type="email"
              required
              autoComplete="email"
              inputMode="email"
              placeholder="to.gmail.sas@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-edge bg-white px-4 py-3 text-base text-ink focus:border-ink focus:ring-2 focus:ring-brand-200 focus:outline-none"
            />
            <button
              type="submit"
              disabled={state === 'sending'}
              className="min-h-12 rounded-xl bg-ink px-5 text-base font-semibold whitespace-nowrap text-white transition-colors hover:bg-brand-700 disabled:cursor-wait disabled:opacity-70"
            >
              {state === 'sending' ? 'Αποστολή…' : 'Θέλω να δοκιμάσω'}
            </button>
          </div>

          {/* Κρυφό πεδίο: ένας άνθρωπος δεν το βλέπει ούτε το γεμίζει. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} name="website" />
          </div>

          <label className="mt-3 flex items-start gap-3 text-sm text-muted">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 flex-none accent-brand-800" />
            <span>
              Συμφωνώ να χρησιμοποιηθεί το email μου μόνο για την πρόσκληση στη δοκιμή.{' '}
              <Link href="/privacy" className="font-semibold text-ink underline underline-offset-4">
                Πολιτική Απορρήτου
              </Link>
            </span>
          </label>

          {error && (
            <p role="alert" className="mt-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
        </form>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-full bg-sage-100 px-3 py-1 text-sage-900">Δωρεάν</span>
        <span className="rounded-full bg-sage-100 px-3 py-1 text-sage-900">Για κινητά Android</span>
        <span className="rounded-full bg-sand px-3 py-1 text-muted">iPhone: σύντομα</span>
      </div>
    </div>
  );
}

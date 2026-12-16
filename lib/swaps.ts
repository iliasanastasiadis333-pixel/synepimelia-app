'use client';

import { useCallback, useEffect, useState } from 'react';
import { authHeaders } from '@/lib/authHeaders';
import { dateKey, loadCustody, type Parent } from '@/lib/custody';
import { DEMO_DAD, DEMO_MOM } from '@/lib/demo';
import { greekError } from '@/lib/errors';

export interface SwapRequest {
  id: string;
  requested_by_id: string;
  original_date: string;
  requested_date: string;
  status: 'pending' | 'approved' | 'declined' | 'withdrawn' | 'cancelled';
  response_notes: string | null;
  responded_at: string | null;
  created_at: string;
}

interface Swaps {
  me: string;
  parents: Parent[];
  requests: SwapRequest[];
}

const inDays = (n: number) => dateKey(new Date(Date.now() + 86400000 * n));

async function loadSwaps(caseId: string, demo: boolean): Promise<Swaps> {
  if (demo) {
    const { me, parents } = await loadCustody(caseId, true);
    const row = { response_notes: null, responded_at: null };
    return {
      me,
      parents,
      requests: [
        { ...row, id: 'swap-1-demo', requested_by_id: DEMO_DAD, original_date: inDays(3), requested_date: inDays(5), status: 'pending', created_at: inDays(-1) },
        { ...row, id: 'swap-2-demo', requested_by_id: DEMO_MOM, original_date: inDays(10), requested_date: inDays(12), status: 'approved', response_notes: 'Συμφωνώ!', responded_at: inDays(-1), created_at: inDays(-2) },
      ],
    };
  }

  const response = await fetch(`/api/calendar/swap-request?caseId=${caseId}`, { headers: await authHeaders() });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return { me: data.me, parents: data.parents, requests: data.requests };
}

// Τα αιτήματα ανταλλαγής της υπόθεσης και η απάντηση σε ένα από αυτά.
export function useSwaps(caseId: string, demo: boolean) {
  const [data, setData] = useState<Swaps>({ me: '', parents: [], requests: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(
    () =>
      loadSwaps(caseId, demo)
        .then((next) => {
          setData(next);
          setError('');
        })
        .catch((err) => setError(greekError(err, 'Δεν φορτώθηκαν τα αιτήματα ανταλλαγής.')))
        .finally(() => setLoading(false)),
    [caseId, demo]
  );

  useEffect(() => {
    reload();
  }, [reload]);

  const respond = async (id: string, status: 'approved' | 'declined' | 'cancelled', notes = '') => {
    const response_notes = notes.trim() || null;
    if (!demo) {
      const response = await fetch(`/api/calendar/swap-request/${id}/respond`, {
        method: 'PUT',
        headers: await authHeaders(),
        body: JSON.stringify({ status, response_notes }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
    }
    setData((current) => ({
      ...current,
      requests: current.requests.map((r) => (r.id === id ? { ...r, status, response_notes, responded_at: new Date().toISOString() } : r)),
    }));
  };

  const pending = data.requests.filter((r) => r.status === 'pending' && r.requested_by_id !== data.me);

  return { ...data, pending, loading, error, reload, respond };
}

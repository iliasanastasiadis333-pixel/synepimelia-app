'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Surface } from '@/components/ui/Surface';
import { PLAY_URL } from '@/components/PlayButton';
import { supabase } from '@/lib/supabaseClient';

// Ο κωδικός πρόσκλησης, όσο ο δεύτερος γονέας δεν έχει μπει στην υπόθεση.
// Όταν μπει, η βάση σβήνει τον κωδικό και η κάρτα δεν εμφανίζεται πια.
export function InviteCard({ caseId, isDemoMode }: { caseId: string; isDemoMode: boolean }) {
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isDemoMode) return;
    supabase
      .from('cases')
      .select('invite_code, parent2_id')
      .eq('id', caseId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) console.error(error);
        setCode(data && !data.parent2_id ? (data.invite_code ?? '') : '');
      });
  }, [caseId, isDemoMode]);

  if (!code) return null;

  // Η κοινοποίηση του κινητού δεν υπάρχει σε όλες τις συσκευές· η αντιγραφή υπάρχει παντού.
  const canShare = typeof navigator !== 'undefined' && !!navigator.share;
  const message = `Σε προσκαλώ στη Συνεπιμέλεια. Κωδικός πρόσκλησης: ${code}\n${PLAY_URL}`;

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
  };

  return (
    <Surface className="space-y-3 p-4">
      <h2 className="font-semibold">Προσκαλέστε τον άλλο γονέα</h2>
      <p className="text-sm text-muted">Δεν έχει συνδεθεί ακόμη. Στείλτε του αυτόν τον κωδικό, να τον βάλει μετά την εγγραφή.</p>
      <p className="rounded-xl bg-sand p-4 text-center font-mono text-2xl font-bold tracking-widest select-all">{code}</p>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={copy}>
          {copied ? 'Αντιγράφηκε' : 'Αντιγραφή'}
        </Button>
        {canShare && (
          <Button className="flex-1" onClick={() => navigator.share({ text: message }).catch(() => {})}>
            Κοινοποίηση
          </Button>
        )}
      </div>
    </Surface>
  );
}

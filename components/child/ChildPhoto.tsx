'use client';

import { Camera, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ChildAvatar } from '@/components/child/ChildAvatar';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { authHeaders } from '@/lib/authHeaders';
import { loadChildPhoto } from '@/lib/childPhoto';
import { greekError } from '@/lib/errors';
import { shrinkPhoto } from '@/lib/media';

export function ChildPhoto({ caseId, name, isDemoMode }: { caseId: string; name: string; isDemoMode: boolean }) {
  const [url, setUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isDemoMode) loadChildPhoto(caseId).then(setUrl).catch(console.error);
  }, [caseId, isDemoMode]);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const photo = await shrinkPhoto(file);
      if (isDemoMode) {
        setUrl(URL.createObjectURL(photo));
      } else {
        const form = new FormData();
        form.set('case_id', caseId);
        form.set('file', photo);
        const headers: Record<string, string> = await authHeaders();
        delete headers['Content-Type']; // στο FormData το βάζει ο browser
        const response = await fetch('/api/child/photo', { method: 'POST', headers, body: form });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error);
        setUrl(await loadChildPhoto(caseId));
      }
    } catch (err) {
      setError(greekError(err, 'Η φωτογραφία δεν ανέβηκε.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      if (!isDemoMode) {
        const response = await fetch(`/api/child/photo?caseId=${caseId}`, { method: 'DELETE', headers: await authHeaders() });
        if (!response.ok) throw new Error();
      }
      setUrl(null);
    } catch {
      setError('Η διαγραφή απέτυχε.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <ChildAvatar name={name} url={url} size={88} />
        <div className="flex flex-col items-start gap-2">
          <Button variant="secondary" size="sm" onClick={() => input.current?.click()} disabled={busy}>
            <Camera className="h-4 w-4" aria-hidden="true" />
            {busy ? 'Περιμένετε...' : url ? 'Αλλαγή φωτογραφίας' : 'Προσθήκη φωτογραφίας'}
          </Button>
          {url && (
            <Button variant="text" size="sm" onClick={remove} disabled={busy}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Διαγραφή
            </Button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted">Τη βλέπουν μόνο οι δύο γονείς.</p>
      <input ref={input} type="file" accept="image/*" onChange={pick} className="hidden" />
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

'use client';

import { Camera, Lock, Paperclip, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextAreaField, TextField } from '@/components/ui/Field';
import { EmptyState, SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { List } from '@/components/ui/Surface';
import { authHeaders } from '@/lib/authHeaders';
import { dateKey } from '@/lib/custodyDays';
import { fromKey } from '@/lib/dates';
import { greekError } from '@/lib/errors';
import { shrinkPhoto } from '@/lib/media';

interface Note {
  id: string;
  note_date: string;
  content: string;
  has_photo: boolean;
  created_at: string;
  updated_at: string;
}

interface Values {
  date: string;
  content: string;
  photo: Blob | null;
  removePhoto: boolean;
}

const longDate = (key: string) => fromKey(key).toLocaleDateString('el-GR', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });

function NoteForm({ note, onSave, onDelete, onClose }: { note: Note | null; onSave: (v: Values) => Promise<void>; onDelete: () => Promise<void>; onClose: () => void }) {
  const today = dateKey(new Date());
  const [date, setDate] = useState(note?.note_date ?? today);
  const [content, setContent] = useState(note?.content ?? '');
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [savedUrl, setSavedUrl] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const hasSaved = !!note?.has_photo && !removePhoto;

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
    } catch {
      setError('Η φωτογραφία δεν διαβάστηκε. Δοκιμάστε άλλη.');
    }
  };

  const showSaved = async () => {
    const response = await fetch(`/api/journal?photo=${note!.id}`, { headers: await authHeaders() });
    const data = await response.json().catch(() => ({}));
    if (response.ok) setSavedUrl(data.url);
    else setError(greekError(data.error, 'Δεν φορτώθηκε η φωτογραφία.'));
  };

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(greekError(err, fallback));
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return setError('Γράψτε τη σημείωση.');
    if (!date || date > today) return setError('Διαλέξτε ημέρα έως σήμερα.');
    run(() => onSave({ date, content: content.trim(), photo, removePhoto }), 'Η σημείωση δεν αποθηκεύτηκε.');
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField label="Ημέρα" type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
      <TextAreaField label="Τι έγινε" rows={6} maxLength={5000} value={content} onChange={(e) => setContent(e.target.value)} />
      {photo || hasSaved ? (
        <div className="space-y-2">
          <div className="flex items-center gap-3 rounded-xl bg-sand p-2">
            <span className="flex-1 pl-2 text-sm">{photo ? 'Η φωτογραφία προστέθηκε' : 'Υπάρχει φωτογραφία'}</span>
            {!photo && !savedUrl && (
              <Button variant="text" size="sm" onClick={showSaved}>
                Δείτε
              </Button>
            )}
            <button
              type="button"
              aria-label="Αφαίρεση φωτογραφίας"
              onClick={() => (photo ? setPhoto(null) : setRemovePhoto(true))}
              className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          {savedUrl && !photo && (
            // eslint-disable-next-line @next/next/no-img-element -- προσωρινός σύνδεσμος
            <img src={savedUrl} alt="Φωτογραφία της σημείωσης" className="max-h-[40vh] w-full rounded-xl object-contain" />
          )}
        </div>
      ) : (
        <Button variant="secondary" size="sm" block onClick={() => input.current?.click()}>
          <Camera className="h-4 w-4" aria-hidden="true" />
          Προσθήκη φωτογραφίας
        </Button>
      )}
      <input ref={input} type="file" accept="image/*" onChange={pick} className="hidden" />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Περιμένετε...' : 'Αποθήκευση'}
        </Button>
      </div>
      {note && (
        <Button variant={confirmDelete ? 'dangerSolid' : 'danger'} block disabled={busy} onClick={() => (confirmDelete ? run(onDelete, 'Η διαγραφή απέτυχε.') : setConfirmDelete(true))}>
          {confirmDelete ? 'Ναι, να διαγραφεί' : 'Διαγραφή σημείωσης'}
        </Button>
      )}
    </form>
  );
}

export function Journal({ caseId, isDemoMode, startNew = false }: { caseId: string; isDemoMode: boolean; startNew?: boolean }) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(!isDemoMode);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Note | 'new' | null>(startNew ? 'new' : null);

  useEffect(() => {
    if (isDemoMode) return;
    (async () => {
      const response = await fetch(`/api/journal?caseId=${caseId}`, { headers: await authHeaders() });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setNotes(data.notes);
    })()
      .catch((err) => setError(greekError(err, 'Δεν φορτώθηκαν οι σημειώσεις.')))
      .finally(() => setLoading(false));
  }, [caseId, isDemoMode]);

  const sorted = (list: Note[]) => [...list].sort((a, b) => b.note_date.localeCompare(a.note_date) || b.created_at.localeCompare(a.created_at));

  const save = async (values: Values) => {
    const existing = editing === 'new' ? null : editing;
    const now = new Date().toISOString();
    let saved: Note = {
      id: existing?.id ?? `demo-${Date.now()}`,
      note_date: values.date,
      content: values.content,
      has_photo: values.photo ? true : values.removePhoto ? false : !!existing?.has_photo,
      created_at: existing?.created_at ?? now,
      updated_at: now,
    };
    if (!isDemoMode) {
      const form = new FormData();
      if (existing) form.set('id', existing.id);
      else form.set('case_id', caseId);
      form.set('date', values.date);
      form.set('content', values.content);
      if (values.photo) form.set('photo', values.photo);
      if (values.removePhoto) form.set('remove_photo', 'true');
      const headers: Record<string, string> = await authHeaders();
      delete headers['Content-Type']; // στο FormData το βάζει ο browser
      const response = await fetch('/api/journal', { method: 'POST', headers, body: form });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error);
      saved = data.note;
    }
    setNotes((list) => sorted(existing ? list.map((n) => (n.id === existing.id ? saved : n)) : [saved, ...list]));
    setEditing(null);
  };

  const remove = async () => {
    const existing = editing as Note;
    if (!isDemoMode) {
      const response = await fetch(`/api/journal?id=${existing.id}`, { method: 'DELETE', headers: await authHeaders() });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error);
    }
    setNotes((list) => list.filter((n) => n.id !== existing.id));
    setEditing(null);
  };

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 px-1 text-muted">
        <Lock className="mt-1 h-4 w-4 flex-none" aria-hidden="true" />
        Τις βλέπετε μόνο εσείς. Ο άλλος γονέας δεν έχει πρόσβαση.
      </p>
      <Button block onClick={() => setEditing('new')}>
        <Plus className="h-5 w-5" aria-hidden="true" />
        Νέα σημείωση
      </Button>
      {error && <Notice tone="error">{error}</Notice>}
      {loading ? (
        <SkeletonList />
      ) : notes.length === 0 ? (
        <EmptyState title="Δεν υπάρχουν σημειώσεις ακόμη" text="Π.χ. τι έγινε σε μια παράδοση, όσο το θυμάστε καλά." />
      ) : (
        <List>
          {notes.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => setEditing(n)} className="block w-full px-4 py-3 text-left">
                <span className="flex items-center gap-1 text-xs font-semibold text-muted">
                  {longDate(n.note_date)}
                  {n.has_photo && <Paperclip className="h-3.5 w-3.5" aria-label="με φωτογραφία" />}
                </span>
                <span className="mt-0.5 line-clamp-3 block break-words whitespace-pre-wrap">{n.content}</span>
              </button>
            </li>
          ))}
        </List>
      )}
      <Sheet open={editing !== null} title={editing === 'new' ? 'Νέα σημείωση' : 'Σημείωση'} onClose={() => setEditing(null)}>
        <NoteForm note={editing === 'new' ? null : editing} onSave={save} onDelete={remove} onClose={() => setEditing(null)} />
      </Sheet>
    </div>
  );
}

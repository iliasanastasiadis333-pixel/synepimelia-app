'use client';

import { Check, Copy, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChildPhoto } from '@/components/child/ChildPhoto';
import { Contacts } from '@/components/child/Contacts';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { List, SectionLabel, Surface } from '@/components/ui/Surface';
import { fromKey } from '@/lib/dates';
import { isDemo } from '@/lib/demo';
import { supabase } from '@/lib/supabaseClient';

export interface Child {
  name: string;
  birthDate: string | null; // YYYY-MM-DD
}

interface ChildInfo {
  amka: string;
  afm: string;
  documentId: string;
  bloodType: string;
  allergies: string;
  medications: string;
  clothingSize: string;
  shoeSize: string;
}

const EMPTY: ChildInfo = { amka: '', afm: '', documentId: '', bloodType: '', allergies: '', medications: '', clothingSize: '', shoeSize: '' };

const BLOOD_TYPES = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const FIELDS: { key: keyof ChildInfo; label: string; copyable: boolean }[] = [
  { key: 'amka', label: 'ΑΜΚΑ', copyable: true },
  { key: 'afm', label: 'ΑΦΜ', copyable: true },
  { key: 'documentId', label: 'Ταυτότητα ή διαβατήριο', copyable: true },
  { key: 'bloodType', label: 'Ομάδα αίματος', copyable: false },
  { key: 'allergies', label: 'Αλλεργίες', copyable: false },
  { key: 'medications', label: 'Φάρμακα', copyable: false },
  { key: 'clothingSize', label: 'Νούμερο ρούχων', copyable: false },
  { key: 'shoeSize', label: 'Νούμερο παπουτσιών', copyable: false },
];

export function ChildInfoBank({ caseId, child }: { caseId: string; child: Child | null }) {
  const [isDemoMode] = useState(isDemo);
  const [info, setInfo] = useState<ChildInfo>(EMPTY);
  const [draft, setDraft] = useState<ChildInfo>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(!isDemoMode);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNote, setSavedNote] = useState('');
  const [copied, setCopied] = useState<keyof ChildInfo | null>(null);

  useEffect(() => {
    // Στο demo δεν υπάρχουν αποθηκευμένα στοιχεία.
    if (isDemoMode) return;
    let cancelled = false;
    (async () => {
      const { data, error: loadError } = await supabase
        .from('child_info')
        .select('amka, afm, document_id, blood_type, allergies, medications, clothing_size, shoe_size')
        .eq('case_id', caseId)
        .maybeSingle();

      if (cancelled) return;
      if (loadError) {
        setError('Δεν φορτώθηκαν τα στοιχεία. Δοκιμάστε ξανά.');
      } else if (data) {
        const loaded: ChildInfo = {
          amka: data.amka ?? '',
          afm: data.afm ?? '',
          documentId: data.document_id ?? '',
          bloodType: data.blood_type ?? '',
          allergies: data.allergies ?? '',
          medications: data.medications ?? '',
          clothingSize: data.clothing_size ?? '',
          shoeSize: data.shoe_size ?? '',
        };
        setInfo(loaded);
        setDraft(loaded);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [caseId, isDemoMode]);

  const startEditing = () => {
    setDraft(info);
    setConsent(false);
    setSavedNote('');
    setError('');
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setError('Χρειάζεται η συγκατάθεσή σας για να αποθηκευτούν τα στοιχεία.');
      return;
    }
    setSaving(true);
    setError('');
    const { error: saveError } = isDemoMode
      ? { error: null }
      : await supabase.from('child_info').upsert(
          {
            case_id: caseId,
            amka: draft.amka.trim() || null,
            afm: draft.afm.trim() || null,
            document_id: draft.documentId.trim() || null,
            blood_type: draft.bloodType || null,
            allergies: draft.allergies.trim() || null,
            medications: draft.medications.trim() || null,
            clothing_size: draft.clothingSize.trim() || null,
            shoe_size: draft.shoeSize.trim() || null,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'case_id' }
        );
    setSaving(false);

    if (saveError) {
      setError('Η αποθήκευση απέτυχε. Δοκιμάστε ξανά.');
      return;
    }
    setInfo(draft);
    setEditing(false);
    setSavedNote('Τα στοιχεία αποθηκεύτηκαν.');
  };

  const copy = async (key: keyof ChildInfo) => {
    await navigator.clipboard.writeText(info[key]);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  if (loading) return <SkeletonList rows={4} />;

  return (
    <div className="space-y-4">
      {savedNote && <Notice tone="success">{savedNote}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      <ChildPhoto caseId={caseId} name={child?.name || 'Παιδί'} isDemoMode={isDemoMode} />

      {child?.name && (
        <div className="px-1">
          <h2 className="text-2xl font-bold break-words">{child.name}</h2>
          {child.birthDate && (
            <p className="text-sm text-muted">
              Ημερομηνία γέννησης: {fromKey(child.birthDate).toLocaleDateString('el-GR', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          )}
        </div>
      )}

      {editing ? (
        <Surface className="p-4">
          <form onSubmit={handleSave} className="space-y-4">
            <TextField label="ΑΜΚΑ" value={draft.amka} maxLength={50} onChange={(e) => setDraft({ ...draft, amka: e.target.value })} />
            <TextField label="ΑΦΜ" value={draft.afm} maxLength={50} onChange={(e) => setDraft({ ...draft, afm: e.target.value })} />
            <TextField
              label="Αριθμός ταυτότητας ή διαβατηρίου"
              value={draft.documentId}
              maxLength={50}
              onChange={(e) => setDraft({ ...draft, documentId: e.target.value })}
            />
            <SelectField label="Ομάδα αίματος" value={draft.bloodType} onChange={(e) => setDraft({ ...draft, bloodType: e.target.value })}>
              {BLOOD_TYPES.map((bt) => (
                <option key={bt} value={bt}>
                  {bt || '—'}
                </option>
              ))}
            </SelectField>
            <TextAreaField label="Αλλεργίες" rows={2} maxLength={500} value={draft.allergies} onChange={(e) => setDraft({ ...draft, allergies: e.target.value })} />
            <TextAreaField label="Φάρμακα" rows={2} maxLength={500} value={draft.medications} onChange={(e) => setDraft({ ...draft, medications: e.target.value })} />
            <TextField label="Νούμερο ρούχων" maxLength={30} value={draft.clothingSize} onChange={(e) => setDraft({ ...draft, clothingSize: e.target.value })} />
            <TextField label="Νούμερο παπουτσιών" maxLength={30} value={draft.shoeSize} onChange={(e) => setDraft({ ...draft, shoeSize: e.target.value })} />

            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-5 w-5 flex-none accent-ink" />
              <span>
                Συναινώ να αποθηκευτούν αυτά τα ευαίσθητα στοιχεία του παιδιού (και στοιχεία υγείας) στη βάση της εφαρμογής, και να είναι ορατά μόνο σε εμένα και στον
                άλλο γονέα της υπόθεσης. Μπορώ να τα διαγράψω ή να ζητήσω τη διαγραφή τους ανά πάσα στιγμή.
              </span>
            </label>

            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => setEditing(false)} disabled={saving}>
                Ακύρωση
              </Button>
              <Button type="submit" className="flex-1" disabled={saving}>
                {saving ? 'Αποθήκευση...' : 'Αποθήκευση'}
              </Button>
            </div>
          </form>
        </Surface>
      ) : (
        <>
          <SectionLabel>Στοιχεία</SectionLabel>
          <List>
            {FIELDS.map(({ key, label, copyable }) => (
              <li key={key} className="flex min-h-16 items-center gap-3 px-4 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-xs text-muted">{label}</span>
                  <span className={`block font-semibold break-all tabular-nums ${info[key] ? '' : 'text-muted'}`}>{info[key] || 'Δεν έχει συμπληρωθεί'}</span>
                </span>
                {copyable && info[key] && (
                  <button
                    type="button"
                    onClick={() => copy(key)}
                    aria-label={`Αντιγραφή ${label}`}
                    className="flex h-11 w-11 flex-none items-center justify-center rounded-xl text-muted hover:bg-sand"
                  >
                    {copied === key ? <Check className="h-5 w-5 text-ok" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
                  </button>
                )}
              </li>
            ))}
          </List>
          <Button block onClick={startEditing}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Επεξεργασία
          </Button>
        </>
      )}

      <Contacts caseId={caseId} isDemoMode={isDemoMode} />
    </div>
  );
}

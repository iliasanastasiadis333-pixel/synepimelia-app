'use client';

import { Copy, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabaseClient';

interface ChildInfo {
  amka: string;
  afm: string;
  documentId: string;
  bloodType: string;
}

const EMPTY: ChildInfo = { amka: '', afm: '', documentId: '', bloodType: '' };

const BLOOD_TYPES = ['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export function ChildInfoBank({ caseId }: { caseId: string }) {
  const [info, setInfo] = useState<ChildInfo>(EMPTY);
  const [draft, setDraft] = useState<ChildInfo>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNote, setSavedNote] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      const { data, error: loadError } = await supabase
        .from('child_info')
        .select('amka, afm, document_id, blood_type')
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
        };
        setInfo(loaded);
        setDraft(loaded);
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [caseId]);

  const startEditing = () => {
    setDraft(info);
    setConsent(false);
    setSavedNote('');
    setError('');
    setEditing(true);
  };

  const handleSave = async () => {
    if (!consent) {
      setError('Χρειάζεται η συγκατάθεσή σας για να αποθηκευτούν τα στοιχεία.');
      return;
    }
    setSaving(true);
    setError('');
    const { error: saveError } = await supabase.from('child_info').upsert(
      {
        case_id: caseId,
        amka: draft.amka.trim() || null,
        afm: draft.afm.trim() || null,
        document_id: draft.documentId.trim() || null,
        blood_type: draft.bloodType || null,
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

  const copy = (text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
  };

  const fieldCard = (label: string, value: string, copyable: boolean) => (
    <div className="p-3 bg-white rounded-lg border border-brand-100">
      <p className="text-xs text-stone-600 font-semibold">{label}</p>
      <div className="flex items-center justify-between mt-2">
        <p className="text-lg font-mono font-bold text-stone-900">{value || '—'}</p>
        {copyable && value && (
          <button
            onClick={() => copy(value)}
            className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-xs hover:bg-brand-200 transition"
            title="Αντιγραφή στο πρόχειρο"
            aria-label={`Αντιγραφή ${label}`}
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  if (loading) {
    return <p className="text-sm text-stone-600">Φόρτωση στοιχείων...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="bg-sand rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-stone-900">Στοιχεία παιδιού</h3>
          {!editing && (
            <button
              onClick={startEditing}
              className="flex items-center gap-1 px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 transition"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Επεξεργασία
            </button>
          )}
        </div>

        {savedNote && <p className="mb-3 text-sm text-green-700">{savedNote}</p>}
        {error && <p className="mb-3 text-sm text-red-600">{error}</p>}

        {editing ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-stone-600 font-semibold">ΑΜΚΑ</span>
                <input
                  value={draft.amka}
                  onChange={(e) => setDraft({ ...draft, amka: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                  maxLength={50}
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-600 font-semibold">ΑΦΜ</span>
                <input
                  value={draft.afm}
                  onChange={(e) => setDraft({ ...draft, afm: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                  maxLength={50}
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-600 font-semibold">Αριθμός ταυτότητας/διαβατηρίου</span>
                <input
                  value={draft.documentId}
                  onChange={(e) => setDraft({ ...draft, documentId: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                  maxLength={50}
                />
              </label>
              <label className="block">
                <span className="text-xs text-stone-600 font-semibold">Ομάδα αίματος</span>
                <select
                  value={draft.bloodType}
                  onChange={(e) => setDraft({ ...draft, bloodType: e.target.value })}
                  className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg bg-white"
                >
                  {BLOOD_TYPES.map((bt) => (
                    <option key={bt} value={bt}>
                      {bt || '—'}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex items-start gap-2 text-sm text-stone-700">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1"
              />
              <span>
                Συναινώ να αποθηκευτούν αυτά τα ευαίσθητα στοιχεία του παιδιού στη βάση της εφαρμογής, και να
                είναι ορατά μόνο σε εμένα και στον άλλο γονέα της υπόθεσης. Μπορώ να τα διαγράψω ή να ζητήσω
                τη διαγραφή τους ανά πάσα στιγμή.
              </span>
            </label>

            <div className="flex gap-2">
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium hover:bg-brand-700 disabled:bg-stone-300 transition"
              >
                {saving ? 'Αποθήκευση...' : 'Αποθήκευση'}
              </button>
              <button
                onClick={() => setEditing(false)}
                disabled={saving}
                className="px-4 py-2 bg-white border border-stone-300 text-stone-700 rounded-lg text-sm font-medium hover:bg-stone-50 transition"
              >
                Ακύρωση
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fieldCard('ΑΜΚΑ', info.amka, true)}
            {fieldCard('ΑΦΜ', info.afm, true)}
            {fieldCard('Ταυτότητα/Διαβατήριο', info.documentId, true)}
            {fieldCard('Ομάδα αίματος', info.bloodType, false)}
          </div>
        )}
      </div>

      <div className="p-4 rounded-xl bg-stone-50 border border-stone-200 text-sm text-stone-600">
        Επαφές ανάγκης και αρχείο εγγράφων: σύντομα.
      </div>
    </div>
  );
}

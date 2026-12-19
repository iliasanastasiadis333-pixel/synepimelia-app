'use client';

import { GraduationCap, Phone, Plus, Stethoscope, UserRound, BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { List, SectionLabel } from '@/components/ui/Surface';
import { supabase } from '@/lib/supabaseClient';

type ContactType = 'pediatrician' | 'school' | 'tutor' | 'other';

interface Contact {
  id: string;
  contact_type: ContactType;
  name: string;
  phone: string | null;
  notes: string | null;
}

const TYPES: Record<ContactType, { label: string; Icon: typeof Phone }> = {
  pediatrician: { label: 'Παιδίατρος / Γιατρός', Icon: Stethoscope },
  school: { label: 'Σχολείο', Icon: GraduationCap },
  tutor: { label: 'Φροντιστήριο / Δραστηριότητα', Icon: BookOpen },
  other: { label: 'Άλλη επαφή', Icon: UserRound },
};

const DEMO_CONTACTS: Contact[] = [
  { id: 'demo-c1', contact_type: 'pediatrician', name: 'Παιδίατρος (παράδειγμα)', phone: '2100000000', notes: null },
  { id: 'demo-c2', contact_type: 'school', name: 'Σχολείο (παράδειγμα)', phone: '2100000001', notes: 'Τάξη Β2' },
];

const COLUMNS = 'id, contact_type, name, phone, notes';

function ContactForm({
  contact,
  onSave,
  onDelete,
  onClose,
}: {
  contact: Contact | null;
  onSave: (values: Omit<Contact, 'id'>) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onClose: () => void;
}) {
  const [type, setType] = useState<ContactType>(contact?.contact_type ?? 'pediatrician');
  const [name, setName] = useState(contact?.name ?? '');
  const [phone, setPhone] = useState(contact?.phone ?? '');
  const [notes, setNotes] = useState(contact?.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<boolean>) => {
    setBusy(true);
    setError('');
    if (!(await action())) {
      setError('Δεν αποθηκεύτηκε. Δοκιμάστε ξανά.');
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('Γράψτε το όνομα.');
    run(() => onSave({ contact_type: type, name: name.trim(), phone: phone.trim() || null, notes: notes.trim() || null }));
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <SelectField label="Τι είναι" value={type} onChange={(e) => setType(e.target.value as ContactType)}>
        {Object.entries(TYPES).map(([key, t]) => (
          <option key={key} value={key}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <TextField label="Όνομα" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
      <TextField label="Τηλέφωνο" type="tel" inputMode="tel" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} />
      <TextAreaField label="Σημείωση (προαιρετικά)" rows={2} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
      {error && <Notice tone="error">{error}</Notice>}
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" onClick={onClose} disabled={busy}>
          Ακύρωση
        </Button>
        <Button type="submit" className="flex-1" disabled={busy}>
          {busy ? 'Περιμένετε...' : 'Αποθήκευση'}
        </Button>
      </div>
      {contact && (
        <Button variant={confirmDelete ? 'dangerSolid' : 'danger'} block onClick={() => (confirmDelete ? run(onDelete) : setConfirmDelete(true))} disabled={busy}>
          {confirmDelete ? 'Ναι, να διαγραφεί' : 'Διαγραφή επαφής'}
        </Button>
      )}
    </form>
  );
}

// Τηλέφωνα γιατρού, σχολείου κ.λπ. Κοινά για τους δύο γονείς.
export function Contacts({ caseId, isDemoMode }: { caseId: string; isDemoMode: boolean }) {
  const [contacts, setContacts] = useState<Contact[]>(isDemoMode ? DEMO_CONTACTS : []);
  const [loading, setLoading] = useState(!isDemoMode);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Contact | 'new' | null>(null);

  useEffect(() => {
    if (isDemoMode) return;
    supabase
      .from('emergency_contacts')
      .select(COLUMNS)
      .eq('case_id', caseId)
      .order('created_at')
      .then(({ data, error: loadError }) => {
        if (loadError) setError('Δεν φορτώθηκαν τα τηλέφωνα.');
        else setContacts(data as Contact[]);
        setLoading(false);
      });
  }, [caseId, isDemoMode]);

  const save = async (values: Omit<Contact, 'id'>) => {
    const existing = editing === 'new' ? null : editing;
    let saved: Contact = { ...values, id: existing?.id ?? `demo-${Date.now()}` };
    if (!isDemoMode) {
      const query = existing
        ? supabase.from('emergency_contacts').update(values).eq('id', existing.id)
        : supabase.from('emergency_contacts').insert({ ...values, case_id: caseId });
      const { data, error: saveError } = await query.select(COLUMNS).single();
      if (saveError) return false;
      saved = data as Contact;
    }
    setContacts((list) => (existing ? list.map((c) => (c.id === existing.id ? saved : c)) : [...list, saved]));
    setEditing(null);
    return true;
  };

  const remove = async () => {
    const existing = editing as Contact;
    if (!isDemoMode) {
      const { error: deleteError } = await supabase.from('emergency_contacts').delete().eq('id', existing.id);
      if (deleteError) return false;
    }
    setContacts((list) => list.filter((c) => c.id !== existing.id));
    setEditing(null);
    return true;
  };

  return (
    <section>
      <SectionLabel>Τηλέφωνα</SectionLabel>
      {error && <Notice tone="error">{error}</Notice>}
      {loading ? (
        <SkeletonList rows={2} />
      ) : (
        contacts.length > 0 && (
          <List>
            {contacts.map((c) => {
              const { Icon, label } = TYPES[c.contact_type] ?? TYPES.other;
              return (
                <li key={c.id} className="flex items-center gap-3 px-4 py-3">
                  <button type="button" onClick={() => setEditing(c)} aria-label={`Αλλαγή: ${c.name}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <Icon className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block font-semibold break-words">{c.name}</span>
                      <span className="block text-sm break-words text-muted">
                        {label}
                        {c.phone ? ` · ${c.phone}` : ''}
                      </span>
                      {c.notes && <span className="block text-sm break-words text-muted">{c.notes}</span>}
                    </span>
                  </button>
                  {c.phone && (
                    <a
                      href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                      aria-label={`Κλήση: ${c.name}`}
                      className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-sage-100 text-ink"
                    >
                      <Phone className="h-5 w-5" aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </List>
        )
      )}
      <Button variant="secondary" block className="mt-3" onClick={() => setEditing('new')}>
        <Plus className="h-4 w-4" aria-hidden="true" />
        Προσθήκη τηλεφώνου
      </Button>
      <Sheet open={editing !== null} title={editing === 'new' ? 'Νέα επαφή' : 'Αλλαγή επαφής'} onClose={() => setEditing(null)}>
        <ContactForm contact={editing === 'new' ? null : editing} onSave={save} onDelete={remove} onClose={() => setEditing(null)} />
      </Sheet>
    </section>
  );
}

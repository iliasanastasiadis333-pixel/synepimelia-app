'use client';

import { BookOpen, Copy, Download, Eye, Phone, School, Stethoscope } from 'lucide-react';
import { useState } from 'react';

interface ChildInfo {
  amka: string;
  afm: string;
  documentId: string;
  bloodType: string;
}

interface EmergencyContact {
  type: 'pediatrician' | 'school' | 'tutor';
  name: string;
  phone: string;
  notes?: string;
}

interface Document {
  id: string;
  title: string;
  type: 'vaccination' | 'court_order' | 'insurance' | 'school' | 'other';
  uploadedDate: string;
  url?: string;
}

export function ChildInfoBank({ caseId }: { caseId: string }) {
  const [isDemoMode] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true'
  );

  const [childInfo] = useState<ChildInfo>({
    amka: '12-345678-9',
    afm: '98-765-432-1',
    documentId: 'Α-ΖΖZZZ-9',
    bloodType: 'O+',
  });

  const [emergencyContacts] = useState<EmergencyContact[]>([
    {
      type: 'pediatrician',
      name: 'Δρ. Γεώργιος Παπαδόπουλος',
      phone: '+30210-1234567',
      notes: 'Δόμιο επιδό, Δευτέρα-Παρασκευή',
    },
    {
      type: 'school',
      name: '3ο Δημοτικό Σχολείο Αθήνας',
      phone: '+30210-9876543',
      notes: 'Τάξη Ε1',
    },
    {
      type: 'tutor',
      name: 'Μαρία Κωνσταντίνου (Μαθήματα Αγγλικών)',
      phone: '+30693-1234567',
    },
  ]);

  const [documents] = useState<Document[]>([
    {
      id: 'doc-1',
      title: 'Βιβλιάριο Εμβολίων',
      type: 'vaccination',
      uploadedDate: '2025-08-15',
    },
    {
      id: 'doc-2',
      title: 'Δικαστική Απόφαση Συνεπιμέλειας',
      type: 'court_order',
      uploadedDate: '2025-01-10',
    },
    {
      id: 'doc-3',
      title: 'Ασφαλιστήριο Συμβόλαιο (ΟΕΚ)',
      type: 'insurance',
      uploadedDate: '2025-07-20',
    },
  ]);

  const handleCopyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    alert(`${label} αντιγράφηκε: ${text}`);
  };

  const getDocumentTypeLabel = (type: Document['type']) => {
    const labels = {
      vaccination: 'Εμβόλια',
      court_order: 'Δικαστική Απόφαση',
      insurance: 'Ασφάλεια',
      school: 'Σχολείο',
      other: 'Άλλο',
    };
    return labels[type];
  };

  const getContactIcon = (type: EmergencyContact['type']) => {
    const icons = {
      pediatrician: Stethoscope,
      school: School,
      tutor: BookOpen,
    };
    return icons[type];
  };

  return (
    <div className="space-y-6">
      <div role="note" className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-sm text-amber-900">
        <strong>Δείγμα.</strong> Η ενότητα είναι σε ετοιμασία: τα στοιχεία είναι επινοημένα, δεν είναι του παιδιού
        σας και δεν αποθηκεύεται τίποτα.
      </div>

      {/* Personal Info Card */}
      <div className="bg-sand rounded-2xl p-6">
        <h3 className="text-lg font-bold text-stone-900 mb-4">Στοιχεία παιδιού</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-3 bg-white rounded-lg border border-brand-100">
            <p className="text-xs text-stone-600 font-semibold">ΑΜΚΑ</p>
            <div className="flex items-center justify-between mt-2">
              <p className="text-lg font-mono font-bold text-stone-900">{childInfo.amka}</p>
              <button
                onClick={() => handleCopyToClipboard(childInfo.amka, 'ΑΜΚΑ')}
                className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-xs hover:bg-brand-200 transition"
                title="Αντιγραφή στο πρόχειρο"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-white rounded-lg border border-brand-100">
            <p className="text-xs text-stone-600 font-semibold">ΑΦΜ</p>
            <div className="flex items-center justify-between mt-2">
              <p className="text-lg font-mono font-bold text-stone-900">{childInfo.afm}</p>
              <button
                onClick={() => handleCopyToClipboard(childInfo.afm, 'ΑΦΜ')}
                className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-xs hover:bg-brand-200 transition"
                title="Αντιγραφή στο πρόχειρο"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-white rounded-lg border border-brand-100">
            <p className="text-xs text-stone-600 font-semibold">Διαβατήριο/Ταυτότητα</p>
            <div className="flex items-center justify-between mt-2">
              <p className="text-lg font-mono font-bold text-stone-900">{childInfo.documentId}</p>
              <button
                onClick={() => handleCopyToClipboard(childInfo.documentId, 'ID')}
                className="px-2 py-1 bg-brand-100 text-brand-700 rounded text-xs hover:bg-brand-200 transition"
                title="Αντιγραφή στο πρόχειρο"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-white rounded-lg border border-brand-100">
            <p className="text-xs text-stone-600 font-semibold">Ομάδα Αίματος</p>
            <p className="text-lg font-bold text-red-600 mt-2">{childInfo.bloodType}</p>
          </div>
        </div>
      </div>

      {/* Emergency Contacts */}
      <div className="space-y-3">
        <h3 className="text-lg font-bold text-stone-900">Επαφές ανάγκης και υγείας</h3>
        <div className="space-y-2">
          {emergencyContacts.map((contact, idx) => {
            const ContactIcon = getContactIcon(contact.type);
            return (
            <div key={idx} className="bg-white rounded-lg shadow p-4 border-l-4 border-red-400">
              <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <ContactIcon className="h-6 w-6 text-brand-700" aria-hidden="true" />
                    <div>
                      <p className="font-semibold text-stone-900">{contact.name}</p>
                      <p className="text-xs text-stone-600">
                        {contact.type === 'pediatrician'
                          ? 'Παιδίατρος'
                          : contact.type === 'school'
                            ? 'Σχολείο'
                            : 'Φροντιστήριο'}
                      </p>
                    </div>
                  </div>
                  {contact.notes && <p className="text-xs text-stone-600 italic">{contact.notes}</p>}
                </div>
                <span className="flex items-center gap-2 px-3 py-2 bg-stone-100 text-stone-700 rounded-lg text-sm whitespace-nowrap">
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  {contact.phone}
                </span>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Documents Archive */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-bold text-stone-900">Αρχείο εγγράφων</h3>
          <button disabled title="Σε ετοιμασία" className="px-3 py-2 bg-brand-600 text-white rounded-lg text-sm font-medium opacity-50 cursor-not-allowed">
            + Προσθήκη Εγγράφου
          </button>
        </div>
        <div className="space-y-2">
          {documents.map((doc) => (
            <div key={doc.id} className="bg-white rounded-lg shadow p-4 flex items-center justify-between hover:shadow-md transition">
              <div className="flex-1">
                <p className="font-semibold text-stone-900">{doc.title}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-stone-600">
                  <span className="px-2 py-1 bg-stone-100 rounded">{getDocumentTypeLabel(doc.type)}</span>
                  <span>Ανέβηκε: {new Date(doc.uploadedDate).toLocaleDateString('el-GR')}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button disabled title="Σε ετοιμασία" aria-label="Προβολή" className="p-2 bg-stone-100 text-stone-500 rounded-lg cursor-not-allowed">
                  <Eye className="h-4 w-4" aria-hidden="true" />
                </button>
                <button disabled title="Σε ετοιμασία" aria-label="Λήψη" className="p-2 bg-stone-100 text-stone-500 rounded-lg cursor-not-allowed">
                  <Download className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}

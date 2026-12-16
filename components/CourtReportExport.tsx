'use client';

import { FileText, Printer } from 'lucide-react';
import { useState, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';

interface ReportOptions {
  dateRange: 'month' | 'quarter' | 'all';
  includeMessages: boolean;
  includeSwaps: boolean;
  includeExpenses: boolean;
}

const RANGES = [
  ['month', 'Τελευταίος μήνας'],
  ['quarter', 'Τελευταίοι 3 μήνες'],
  ['all', 'Όλο το διάστημα'],
] as const;

const SECTIONS = [
  ['includeMessages', 'Μηνύματα και σημάνσεις τόνου'],
  ['includeSwaps', 'Ανταλλαγές ημερών'],
  ['includeExpenses', 'Έξοδα και ισοζύγιο'],
] as const;

export function CourtReportExport({ caseId }: { caseId: string }) {
  const [isDemoMode] = useState(() =>
    typeof window !== 'undefined' && localStorage.getItem('demo_mode') === 'true'
  );

  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  const [options, setOptions] = useState<ReportOptions>({
    dateRange: 'month',
    includeMessages: true,
    includeSwaps: true,
    includeExpenses: true,
  });

  // Mock data for demo
  const mockMessages = [
    {
      id: 'msg-1',
      sender: 'Γιάννης',
      content: 'Θα παραλάβω το παιδί στις 5 το απόγευμα',
      tone: 'neutral',
      created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
      flagged: false,
    },
    {
      id: 'msg-2',
      sender: 'Μαρία',
      content: 'Ξέρω ότι δεν σας ενδιαφέρει αλλά κάντε το ότι σας λέω!',
      tone: 'negative',
      created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
      flagged: true,
    },
  ];

  const mockSwaps = [
    {
      id: 'swap-1',
      requester: 'Γιάννης',
      requested_date: '2025-09-15',
      offered_date: '2025-09-17',
      status: 'approved',
      reason: 'Δουλειακή συνάντηση',
    },
    {
      id: 'swap-2',
      requester: 'Μαρία',
      requested_date: '2025-09-22',
      offered_date: '2025-09-24',
      status: 'pending',
      reason: null,
    },
  ];

  const mockExpenses = [
    { id: 'exp-1', title: 'Ιατρική εξέταση', amount: 150, payer: 'Γιάννης', status: 'approved' },
    { id: 'exp-2', title: 'Σχολικά είδη', amount: 85, payer: 'Μαρία', status: 'pending' },
  ];

  const getDateRangeLabel = () => {
    const today = new Date();
    let startDate: Date;

    if (options.dateRange === 'month') {
      startDate = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    } else if (options.dateRange === 'quarter') {
      startDate = new Date(today.getFullYear(), today.getMonth() - 3, today.getDate());
    } else {
      startDate = new Date(2020, 0, 1);
    }

    return `${startDate.toLocaleDateString('el-GR')} - ${today.toLocaleDateString('el-GR')}`;
  };

  const handleGenerateReport = () => {
    setShowPreview(true);
  };

  const handlePrint = () => {
    if (printRef.current) {
      const printWindow = window.open('', '', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(printRef.current.innerHTML);
        printWindow.document.close();
        setTimeout(() => {
          printWindow.print();
        }, 250);
      }
    }
  };

  return (
    <>
      <Button variant="secondary" block onClick={() => setShowModal(true)}>
        <FileText className="h-4 w-4" aria-hidden="true" />
        Αναφορά (δείγμα)
      </Button>

      <Sheet open={showModal} title="Αναφορά ιστορικού" onClose={() => setShowModal(false)}>
        <Notice tone="warn">Σε ετοιμασία: η αναφορά δείχνει ενδεικτικά στοιχεία, όχι τα δικά σας.</Notice>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Χρονικό διάστημα</legend>
          <div className="divide-y divide-line rounded-xl border border-line">
            {RANGES.map(([value, label]) => (
              <label key={value} className="flex min-h-12 items-center gap-3 px-4">
                <input
                  type="radio"
                  name="dateRange"
                  checked={options.dateRange === value}
                  onChange={() => setOptions({ ...options, dateRange: value })}
                  className="h-5 w-5 accent-ink"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Ενότητες</legend>
          <div className="divide-y divide-line rounded-xl border border-line">
            {SECTIONS.map(([key, label]) => (
              <label key={key} className="flex min-h-12 items-center gap-3 px-4">
                <input
                  type="checkbox"
                  checked={options[key]}
                  onChange={(e) => setOptions({ ...options, [key]: e.target.checked })}
                  className="h-5 w-5 accent-ink"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <Button
          block
          onClick={() => {
            setShowModal(false);
            handleGenerateReport();
          }}
        >
          Προβολή δείγματος
        </Button>
      </Sheet>

      {/* Print Preview */}
      <Sheet open={showPreview} title="Προεπισκόπηση δείγματος" onClose={() => setShowPreview(false)} wide>
            <Button block onClick={handlePrint}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Εκτύπωση ή PDF
            </Button>

            {/* Printable Content */}
            <div
              ref={printRef}
              className="space-y-6 p-8 bg-white text-stone-900 print:p-0"
              style={{ fontSize: '12pt', lineHeight: '1.6' }}
            >
              <div style={{ border: '3px solid #b91c1c', color: '#b91c1c', padding: '12px', textAlign: 'center', fontWeight: 700 }}>
                ΔΕΙΓΜΑ — Τα ονόματα, τα μηνύματα και τα ποσά είναι επινοημένα. Δεν αποτελεί καταγραφή καμίας υπόθεσης.
              </div>

              {/* Header */}
              <div className="text-center space-y-2 border-b pb-6">
                <h1 className="text-3xl font-bold">ΔΕΙΓΜΑ ΑΝΑΦΟΡΑΣ</h1>
                <p className="text-sm text-stone-600">Ψηφιακή Κατάγραφη Συνεπιμέλειας</p>
                <p className="text-xs text-stone-500">Πλατφόρμα: Συνεπιμέλεια v1.0</p>
              </div>

              {/* Case Info */}
              <div className="grid grid-cols-2 gap-6 text-sm">
                <div>
                  <p className="font-semibold text-stone-700">Αριθμός Υπόθεσης</p>
                  <p className="text-stone-900 font-mono">{caseId}</p>
                </div>
                <div>
                  <p className="font-semibold text-stone-700">Ημερομηνία Έκδοσης</p>
                  <p className="text-stone-900">{new Date().toLocaleDateString('el-GR')}</p>
                </div>
                <div>
                  <p className="font-semibold text-stone-700">Εύρος Αναφοράς</p>
                  <p className="text-stone-900">{getDateRangeLabel()}</p>
                </div>
                <div>
                  <p className="font-semibold text-stone-700">Συμμετέχοντες</p>
                  <p className="text-stone-900">Γιάννης & Μαρία</p>
                </div>
              </div>

              {/* Messages Section */}
              {options.includeMessages && (
                <div className="space-y-3 border-t pt-6">
                  <h2 className="text-lg font-bold text-stone-900">Μηνύματα & Σημάνσεις Τόνου</h2>
                  <div className="space-y-2">
                    {mockMessages.map((msg) => (
                      <div key={msg.id} className="p-3 border border-stone-200 rounded text-sm">
                        <div className="flex justify-between items-start gap-4">
                          <div className="flex-1">
                            <p className="font-semibold text-stone-900">{msg.sender}</p>
                            <p className="text-stone-800 my-1">"{msg.content}"</p>
                            <p className="text-xs text-stone-600">{new Date(msg.created_at).toLocaleDateString('el-GR')}</p>
                          </div>
                          {msg.flagged && (
                            <div className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs font-semibold">
                              ΑΡΝΗΤΙΚΟΣ ΤΟΝΟΣ
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Swaps Section */}
              {options.includeSwaps && (
                <div className="space-y-3 border-t pt-6">
                  <h2 className="text-lg font-bold text-stone-900">Ιστορικό Ανταλλαγών Ημερών</h2>
                  <table className="w-full text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-stone-300">
                        <th className="text-left p-2 font-semibold">Αιτών</th>
                        <th className="text-left p-2 font-semibold">Ζήτησε</th>
                        <th className="text-left p-2 font-semibold">Προσφέρει</th>
                        <th className="text-left p-2 font-semibold">Κατάσταση</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockSwaps.map((swap) => (
                        <tr key={swap.id} className="border-b border-stone-200">
                          <td className="p-2">{swap.requester}</td>
                          <td className="p-2">{swap.requested_date}</td>
                          <td className="p-2">{swap.offered_date}</td>
                          <td className="p-2">
                            <span
                              className={`px-2 py-1 rounded text-xs font-semibold ${
                                swap.status === 'approved'
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {swap.status === 'approved' ? 'Εγκρίθηκε' : 'Εκκρεμής'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Expenses Section */}
              {options.includeExpenses && (
                <div className="space-y-3 border-t pt-6">
                  <h2 className="text-lg font-bold text-stone-900">Εκκαθάριση Εξόδων</h2>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded">
                      <p className="text-xs text-stone-600">Σύνολο Εγκριμένων Εξόδων</p>
                      <p className="text-2xl font-bold text-emerald-700">€235.00</p>
                    </div>
                    <div className="p-3 bg-brand-50 border border-brand-200 rounded">
                      <p className="text-xs text-stone-600">Τρέχον Ισοζύγιο</p>
                      <p className="text-2xl font-bold text-brand-700">Γιάννης -€75.00</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer */}
              <div className="border-t pt-6 text-center space-y-2 text-xs text-stone-600">
                <p className="font-semibold">Δείγμα αναφοράς με ενδεικτικά στοιχεία.</p>
                <p className="text-stone-500">
                  Δημιουργήθηκε: {new Date().toLocaleString('el-GR')}
                </p>
              </div>
            </div>
      </Sheet>
    </>
  );
}

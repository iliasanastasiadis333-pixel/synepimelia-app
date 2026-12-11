'use client';

import { ArrowLeftRight, CalendarDays, EllipsisVertical, FolderHeart, MessageCircle, Settings, Wallet } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CustodyCalendar } from '@/components/CustodyCalendar';
import { MessageForm } from '@/components/MessageForm';
import { SwapRequestsList } from '@/components/SwapRequestsList';
import { ExpenseTracker } from '@/components/ExpenseTracker';
import { ChildInfoBank } from '@/components/ChildInfoBank';
import { CourtReportExport } from '@/components/CourtReportExport';
import { ChatView } from '@/components/ChatView';
import { AuthShell } from '@/components/AuthShell';
import { Logo } from '@/components/Logo';

type Section = 'messages' | 'calendar' | 'swaps' | 'expenses' | 'infobank' | 'account';

const SECTION_LABELS: Record<Section, string> = {
  messages: 'Συνομιλία',
  calendar: 'Ημερολόγιο',
  swaps: 'Ανταλλαγές',
  expenses: 'Έξοδα',
  infobank: 'Φάκελος παιδιού',
  account: 'Λογαριασμός',
};

const SECTION_ICONS: Record<Section, typeof MessageCircle> = {
  messages: MessageCircle,
  calendar: CalendarDays,
  swaps: ArrowLeftRight,
  expenses: Wallet,
  infobank: FolderHeart,
  account: Settings,
};

export default function Dashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [caseId, setCaseId] = useState('');
  // Κείμενο του πεδίου «Κωδικός υπόθεσης» (χωριστά από την ενεργή υπόθεση,
  // ώστε να μπορείς να γράψεις κανονικά πριν πατήσεις «Άνοιγμα»).
  const [caseInput, setCaseInput] = useState('');
  const [caseLoadError, setCaseLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  // Η αρχική ενότητα είναι η συνομιλία· στο κινητό τα υπόλοιπα ανοίγουν από το μενού (⋮).
  const [activeTab, setActiveTab] = useState<Section>('messages');
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Check if user is logged in on mount
  useEffect(() => {
    const checkUser = async () => {
      // Check for demo mode in localStorage
      const demoMode = localStorage.getItem('demo_mode') === 'true';
      if (demoMode) {
        const demoCaseId = localStorage.getItem('demo_case_id') || '00000000-0000-0000-0000-000000000099';
        setIsDemoMode(true);
        setIsLoggedIn(true);
        setCaseId(demoCaseId);
        return;
      }

      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(!!data.session);

      if (data.session) {
        // Η υπόθεση φορτώνεται από τον server (με έλεγχο του token), όχι από τον browser.
        const res = await fetch('/api/my-case', {
          headers: { Authorization: `Bearer ${data.session.access_token}` },
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setCaseLoadError(body.error || 'Δεν φορτώθηκε η υπόθεση');
          return;
        }
        if (!body.caseId) {
          window.location.replace('/onboarding');
          return;
        }
        setCaseId(body.caseId);
      }
    };
    checkUser();

    // Listen for auth changes
    const { data: listener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Στο demo δεν υπάρχει συνεδρία· δεν πρέπει να μας πετάει στην οθόνη εισόδου.
        if (localStorage.getItem('demo_mode') === 'true') return;
        setIsLoggedIn(!!session);
      }
    );

    return () => {
      listener?.subscription.unsubscribe();
    };
  }, []);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      alert('Ελέγξτε το email σας για τον σύνδεσμο επιβεβαίωσης.');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Η εγγραφή απέτυχε');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Η σύνδεση απέτυχε');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    localStorage.removeItem('demo_mode');
    setIsDemoMode(false);
    if (!isDemoMode) {
      await supabase.auth.signOut();
    }
    setCaseId('');
    setIsLoggedIn(false);
  };

  const handleDemoMode = () => {
    // Use real demo user IDs from database
    const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001'; // Mom
    const DEMO_CASE_ID = '00000000-0000-0000-0000-000000000099';

    localStorage.setItem('demo_mode', 'true');
    localStorage.setItem('demo_user_id', DEMO_USER_ID);
    localStorage.setItem('demo_case_id', DEMO_CASE_ID);
    setIsDemoMode(true);
    setIsLoggedIn(true);
    setCaseId(DEMO_CASE_ID);
    setEmail('');
    setPassword('');
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    setDeleteError('');

    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error('Δεν βρέθηκε ενεργή συνεδρία');

      const response = await fetch('/api/account/delete', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Η διαγραφή απέτυχε. Δοκιμάστε ξανά.');

      await supabase.auth.signOut();
      localStorage.clear();
      window.location.href = '/';
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Η διαγραφή απέτυχε');
      setIsDeleting(false);
    }
  };

  // Login Screen
  if (!isLoggedIn) {
    return (
      <AuthShell title="Είσοδος">
        <form onSubmit={handleSignIn} className="space-y-4">
          <input
            type="email"
            placeholder="Email"
            aria-label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          <input
            type="password"
            placeholder="Κωδικός πρόσβασης"
            aria-label="Κωδικός πρόσβασης"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-transparent"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="flex-1 px-4 py-3 bg-brand-700 text-white font-semibold rounded-full hover:bg-brand-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              {isLoading ? 'Περιμένετε...' : 'Σύνδεση'}
            </button>
            <button
              type="button"
              onClick={handleSignUp}
              disabled={isLoading || !email || !password}
              className="flex-1 px-4 py-3 border border-stone-300 bg-white font-semibold rounded-full hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
            >
              Εγγραφή
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">{error}</div>
        )}

        <button
          type="button"
          onClick={handleDemoMode}
          className="w-full px-4 py-3 bg-coral-600 text-white font-semibold rounded-full hover:bg-coral-500 transition"
        >
          Άνοιγμα του demo
        </button>
      </AuthShell>
    );
  }

  const openSection = (s: Section) => {
    setActiveTab(s);
    setMenuOpen(false);
  };

  // Dashboard
  return (
    <main className="min-h-screen bg-paper">
      {/* Κινητό: μπάρα με τίτλο ενότητας και μενού (⋮) */}
      <div className="md:hidden sticky top-0 z-40 bg-white border-b border-stone-200">
        <div className="px-4 py-3 flex items-center justify-between">
          <button onClick={() => openSection('messages')} className="text-left min-w-0">
            <span className="block text-lg font-bold text-stone-900 truncate">{SECTION_LABELS[activeTab]}</span>
            {isDemoMode && <span className="text-xs text-coral-700 font-semibold">Δοκιμαστική λειτουργία</span>}
          </button>
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Μενού"
            aria-expanded={menuOpen}
            className="w-10 h-10 flex items-center justify-center rounded-full text-stone-700 hover:bg-stone-100"
          >
            <EllipsisVertical className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {menuOpen && (
          <div className="absolute right-3 top-14 w-64 bg-white rounded-xl shadow-2xl border border-stone-200 py-2 z-50">
            {(Object.keys(SECTION_LABELS) as Section[]).map((s) => {
              const Icon = SECTION_ICONS[s];
              return (
                <button
                  key={s}
                  onClick={() => openSection(s)}
                  className={`w-full flex items-center gap-3 text-left px-4 py-3 text-sm font-medium hover:bg-stone-50 ${
                    activeTab === s ? 'text-brand-600' : 'text-stone-800'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {SECTION_LABELS[s]}
                </button>
              );
            })}
            {caseId && (
              <div className="px-4 py-2 border-t border-stone-100 mt-1">
                <CourtReportExport caseId={caseId} />
              </div>
            )}
            {caseId && (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setCaseId('');
                }}
                className="w-full text-left px-4 py-3 text-sm font-medium text-stone-800 hover:bg-stone-50"
              >
                Αλλαγή υπόθεσης
              </button>
            )}
            <button
              onClick={() => {
                setMenuOpen(false);
                handleSignOut();
              }}
              className="w-full text-left px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 border-t border-stone-100 mt-1"
            >
              Αποσύνδεση
            </button>
          </div>
        )}
      </div>

      {/* Header (υπολογιστής) */}
      <div className="hidden md:block sticky top-0 z-40 bg-white border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <Logo />
            {isDemoMode && (
              <span className="px-3 py-1 bg-coral-100 text-coral-800 text-xs font-semibold rounded-full">
                Δοκιμαστική λειτουργία με παραδείγματα
              </span>
            )}
          </div>
          <div className="flex gap-2">
            {caseId && <CourtReportExport caseId={caseId} />}
            <button
              onClick={handleSignOut}
              className="px-4 py-2 border border-stone-300 font-medium rounded-lg hover:bg-stone-50 transition"
            >
              Αποσύνδεση
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-8">
        {/* Case Selection */}
        {!caseId ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center space-y-4">
            <h2 className="text-2xl font-bold text-stone-900">Επιλέξτε υπόθεση</h2>
            <p className="text-stone-600 max-w-md mx-auto">
              Γράψτε τον κωδικό της υπόθεσης για να δείτε το ημερολόγιο, τα μηνύματα και τις ανταλλαγές.
            </p>
            <div className="flex gap-2 max-w-md mx-auto pt-4">
              <input
                type="text"
                placeholder="Κωδικός υπόθεσης"
                value={caseInput}
                onChange={(e) => setCaseInput(e.target.value)}
                className="flex-1 px-4 py-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <button
                onClick={() => {
                  if (caseInput.trim()) setCaseId(caseInput.trim());
                }}
                disabled={!caseInput.trim()}
                className="px-6 py-2.5 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:bg-stone-400 transition"
              >
                Άνοιγμα
              </button>
            </div>
            {caseLoadError && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
                Σφάλμα φόρτωσης: {caseLoadError}
              </p>
            )}
            <p className="text-xs text-stone-500 pt-4">
              Αν δεν έχετε κωδικό υπόθεσης, ζητήστε τον από τον διαχειριστή της.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Case Header (μόνο υπολογιστής) */}
            <div className="hidden md:flex bg-white rounded-lg shadow p-4 flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
              <div className="min-w-0">
                <h2 className="text-xl font-bold text-stone-900">Η υπόθεσή σας</h2>
                <p className="text-xs sm:text-sm text-stone-600 mt-1 font-mono break-all">{caseId}</p>
              </div>
              <button
                onClick={() => setCaseId('')}
                className="self-start sm:self-auto px-4 py-2 border border-stone-300 text-stone-700 rounded-lg hover:bg-stone-50 transition"
              >
                Αλλαγή υπόθεσης
              </button>
            </div>

            {/* Tab Navigation (μόνο υπολογιστής· στο κινητό χρησιμοποιείται το μενού ⋮) */}
            <div className="hidden md:block bg-white rounded-lg shadow border-b border-stone-200">
              <div className="flex overflow-x-auto">
                {(['calendar', 'swaps', 'expenses', 'infobank', 'messages'] as Section[]).map((s) => {
                  const Icon = SECTION_ICONS[s];
                  return (
                    <button
                      key={s}
                      onClick={() => setActiveTab(s)}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 font-medium transition whitespace-nowrap ${
                        activeTab === s
                          ? 'text-brand-600 border-b-2 border-brand-600'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {SECTION_LABELS[s]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                {activeTab === 'calendar' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Πρόγραμμα φύλαξης</h3>
                    <CustodyCalendar caseId={caseId} />
                  </div>
                )}

                {activeTab === 'expenses' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Κοινά έξοδα</h3>
                    <ExpenseTracker caseId={caseId} />
                  </div>
                )}

                {activeTab === 'infobank' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Φάκελος παιδιού</h3>
                    <ChildInfoBank caseId={caseId} />
                  </div>
                )}

                {activeTab === 'messages' && (
                  <div className="bg-white rounded-lg shadow p-4 md:p-6 space-y-4">
                    <ChatView caseId={caseId} isDemoMode={isDemoMode} />
                    <div className="border-t border-stone-200 pt-4">
                      <h3 className="hidden md:block text-lg font-bold text-stone-900 mb-4">Νέο μήνυμα</h3>
                      <MessageForm caseId={caseId} />
                    </div>
                  </div>
                )}

                {activeTab === 'swaps' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Ανταλλαγές ημερών</h3>
                    <div className="text-stone-600 text-sm mb-4">
                      Για νέο αίτημα, ανοίξτε το Ημερολόγιο και πατήστε «Αλλαγή» σε μια ημέρα.
                    </div>
                    <SwapRequestsList caseId={caseId} />
                  </div>
                )}
              </div>

              {/* Sidebar (μόνο υπολογιστής) */}
              <div className="space-y-6 hidden lg:block">
                {/* Swap Requests */}
                {activeTab !== 'swaps' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Αιτήματα</h3>
                    <SwapRequestsList caseId={caseId} />
                  </div>
                )}

                {/* Calendar Preview */}
                {activeTab !== 'calendar' && (
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="text-lg font-bold text-stone-900 mb-4">Ημερολόγιο</h3>
                    <div className="text-stone-600 text-sm">
                      <p>Ανοίξτε την καρτέλα Ημερολόγιο για να δείτε το πρόγραμμα φύλαξης.</p>
                    </div>
                  </div>
                )}

                {/* Quick Links */}
                <div className="bg-sand rounded-lg p-6">
                  <h3 className="text-lg font-bold text-stone-900 mb-3">Χρήσιμα</h3>
                  <ul className="list-disc pl-4 space-y-2 text-sm text-stone-700">
                    <li>Πατήστε «Αλλαγή» σε μια ημέρα για αίτημα ανταλλαγής.</li>
                    <li>Τα μηνύματα ελέγχονται για τον τόνο τους πριν σταλούν.</li>
                    <li>Πετρόλ: μπαμπάς. Κεραμιδί: μαμά.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {!isDemoMode && (
        <div
          className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 ${
            activeTab === 'account' ? '' : 'hidden md:block'
          }`}
        >
          <div className="bg-white rounded-lg shadow p-6 border border-red-200 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-stone-900">Διαγραφή λογαριασμού</h3>
              <p className="text-sm text-stone-600 mt-1">
                Τα προσωπικά σας στοιχεία διαγράφονται και ο λογαριασμός σας δεν μπορεί να ξαναχρησιμοποιηθεί.
                Τα κοινά δεδομένα της υπόθεσης (μηνύματα, έξοδα, πρόγραμμα) παραμένουν για τον άλλο γονέα,
                με την ταυτότητά σας ανωνυμοποιημένη.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder='Πληκτρολογήστε "ΔΙΑΓΡΑΦΗ"'
                disabled={isDeleting}
                className="flex-1 px-4 py-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== 'ΔΙΑΓΡΑΦΗ' || isDeleting}
                className="px-4 py-2.5 bg-red-600 text-white font-medium rounded-lg hover:bg-red-700 disabled:bg-stone-300 disabled:cursor-not-allowed transition"
              >
                {isDeleting ? 'Διαγραφή...' : 'Διαγραφή λογαριασμού'}
              </button>
            </div>
            {deleteError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                {deleteError}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Footer (μόνο υπολογιστής) */}
      <div className="hidden md:block bg-white border-t border-stone-200 mt-16 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center text-stone-600 text-sm">
          <p>Συνεπιμέλεια</p>
        </div>
      </div>
    </main>
  );
}

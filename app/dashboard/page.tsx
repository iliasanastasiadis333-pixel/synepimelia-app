'use client';

import { ArrowLeft, ArrowLeftRight, CalendarDays, ChevronRight, FolderHeart, House, LayoutGrid, MessageCircle, Settings, Wallet } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CustodyCalendar } from '@/components/CustodyCalendar';
import { HomeView } from '@/components/HomeView';
import { SwapRequestsList } from '@/components/SwapRequestsList';
import { ExpenseTracker } from '@/components/ExpenseTracker';
import { ChildInfoBank } from '@/components/ChildInfoBank';
import { CourtReportExport } from '@/components/CourtReportExport';
import { ChatView } from '@/components/ChatView';
import { AuthShell } from '@/components/AuthShell';
import { Logo } from '@/components/Logo';

type Section = 'home' | 'calendar' | 'expenses' | 'messages' | 'more' | 'swaps' | 'infobank' | 'account';

const SECTION_LABELS: Record<Section, string> = {
  home: 'Αρχική',
  calendar: 'Ημερολόγιο',
  expenses: 'Έξοδα',
  messages: 'Μηνύματα',
  more: 'Περισσότερα',
  swaps: 'Ανταλλαγές',
  infobank: 'Φάκελος παιδιού',
  account: 'Λογαριασμός',
};

const SECTION_ICONS: Record<Section, typeof MessageCircle> = {
  home: House,
  calendar: CalendarDays,
  expenses: Wallet,
  messages: MessageCircle,
  more: LayoutGrid,
  swaps: ArrowLeftRight,
  infobank: FolderHeart,
  account: Settings,
};

const TABS: Section[] = ['home', 'calendar', 'expenses', 'messages', 'more'];
const MORE: Section[] = ['swaps', 'infobank', 'account'];

export default function Dashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [caseId, setCaseId] = useState('');
  const [caseLoadError, setCaseLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<Section>('home');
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
          className="w-full px-4 py-3 bg-brand-800 text-white font-semibold rounded-full hover:bg-brand-800 transition"
        >
          Άνοιγμα του demo
        </button>
      </AuthShell>
    );
  }

  const isSub = MORE.includes(activeTab);

  // Dashboard
  return (
    <main className="min-h-screen bg-paper pb-24">
      <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-xl items-center gap-3 px-4">
          {isSub ? (
            <button type="button" onClick={() => setActiveTab('more')} aria-label="Πίσω" className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : null}
          {activeTab === 'home' ? <Logo /> : <h1 className="text-xl font-extrabold">{SECTION_LABELS[activeTab]}</h1>}
          {isDemoMode && (
            <span className="ml-auto rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-900">Δοκιμαστική λειτουργία</span>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-4 px-4 pt-1">
        {!caseId ? (
          <div className="space-y-4 rounded-[2rem] bg-white p-8 text-center">
            {caseLoadError ? (
              <>
                <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">Σφάλμα φόρτωσης: {caseLoadError}</p>
                <button type="button" onClick={() => window.location.reload()} className="rounded-2xl bg-brand-800 px-6 py-3 font-bold text-white">
                  Δοκιμή ξανά
                </button>
              </>
            ) : (
              <p className="text-stone-600">Φόρτωση υπόθεσης...</p>
            )}
          </div>
        ) : (
          <>
            {activeTab === 'home' && <HomeView caseId={caseId} isDemoMode={isDemoMode} onOpen={setActiveTab} />}
            {activeTab === 'calendar' && <CustodyCalendar caseId={caseId} />}
            {activeTab === 'expenses' && <ExpenseTracker caseId={caseId} />}
            {activeTab === 'messages' && <ChatView caseId={caseId} isDemoMode={isDemoMode} />}
            {activeTab === 'swaps' && (
              <div className="space-y-4">
                <p className="text-sm text-stone-600">Για νέο αίτημα, ανοίξτε το Ημερολόγιο και επιλέξτε μια ημέρα.</p>
                <SwapRequestsList caseId={caseId} />
              </div>
            )}
            {activeTab === 'infobank' && (
              <div className="rounded-[2rem] bg-white p-5">
                <ChildInfoBank caseId={caseId} />
              </div>
            )}
            {activeTab === 'more' && (
              <ul className="space-y-3">
                {MORE.map((s) => {
                  const Icon = SECTION_ICONS[s];
                  return (
                    <li key={s}>
                      <button type="button" onClick={() => setActiveTab(s)} className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left font-bold">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-100 text-sage-800">
                          <Icon className="h-6 w-6" aria-hidden="true" />
                        </span>
                        <span className="flex-1">{SECTION_LABELS[s]}</span>
                        <ChevronRight className="h-5 w-5 text-stone-400" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {activeTab === 'account' && (
              <div className="space-y-4">
                <div className="space-y-3 rounded-[2rem] bg-white p-5">
                  <CourtReportExport caseId={caseId} />
                  <button type="button" onClick={handleSignOut} className="w-full rounded-2xl border border-stone-300 px-4 py-3 font-bold">
                    Αποσύνδεση
                  </button>
                </div>
                {!isDemoMode && (
                  <div className="space-y-3 rounded-[2rem] border border-red-200 bg-white p-5">
                    <h2 className="font-bold">Διαγραφή λογαριασμού</h2>
                    <p className="text-sm text-stone-600">
                      Διαγράφονται ο λογαριασμός σας, το όνομά σας, τα μηνύματα, τα έξοδα και τα αιτήματά σας. Το εγκεκριμένο
                      πρόγραμμα φύλαξης παραμένει ως ιστορικό για τον άλλο γονέα.
                    </p>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder='Πληκτρολογήστε "ΔΙΑΓΡΑΦΗ"'
                      aria-label="Επιβεβαίωση διαγραφής"
                      disabled={isDeleting}
                      className="w-full rounded-2xl border border-stone-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                    <button
                      type="button"
                      onClick={handleDeleteAccount}
                      disabled={deleteConfirmText !== 'ΔΙΑΓΡΑΦΗ' || isDeleting}
                      className="w-full rounded-2xl bg-red-600 px-4 py-3 font-bold text-white disabled:bg-stone-300"
                    >
                      {isDeleting ? 'Διαγραφή...' : 'Διαγραφή λογαριασμού'}
                    </button>
                    {deleteError && <p className="rounded-2xl bg-red-50 p-3 text-sm text-red-800">{deleteError}</p>}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-5">
          {TABS.map((s) => {
            const Icon = SECTION_ICONS[s];
            const active = activeTab === s || (s === 'more' && isSub);
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => setActiveTab(s)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex w-full flex-col items-center gap-1 py-2.5 text-[11px] font-semibold ${active ? 'text-brand-900' : 'text-stone-500'}`}
                >
                  <span className={`flex h-7 w-12 items-center justify-center rounded-full ${active ? 'bg-sage-200' : ''}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {SECTION_LABELS[s]}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </main>
  );
}

'use client';

import { ArrowLeft, CalendarDays, FolderHeart, House, LayoutGrid, MessageCircle, Settings, Wallet } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CalendarSection, type CalendarView } from '@/components/CalendarSection';
import { HomeView, type HomeTarget } from '@/components/HomeView';
import { ExpenseTracker } from '@/components/ExpenseTracker';
import { ChildInfoBank } from '@/components/ChildInfoBank';
import { CourtReportExport } from '@/components/CourtReportExport';
import { ChatView } from '@/components/ChatView';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { List, ListRow, Surface } from '@/components/ui/Surface';
import { greekError } from '@/lib/errors';

type Section = 'home' | 'calendar' | 'expenses' | 'messages' | 'more' | 'infobank' | 'account';

const SECTION_LABELS: Record<Section, string> = {
  home: 'Αρχική',
  calendar: 'Ημερολόγιο',
  expenses: 'Έξοδα',
  messages: 'Μηνύματα',
  more: 'Περισσότερα',
  infobank: 'Φάκελος παιδιού',
  account: 'Λογαριασμός',
};

const SECTION_ICONS: Record<Section, typeof MessageCircle> = {
  home: House,
  calendar: CalendarDays,
  expenses: Wallet,
  messages: MessageCircle,
  more: LayoutGrid,
  infobank: FolderHeart,
  account: Settings,
};

const TABS: Section[] = ['home', 'calendar', 'expenses', 'messages', 'more'];
const MORE: Section[] = ['infobank', 'account'];
const MORE_TEXT: Partial<Record<Section, string>> = {
  infobank: 'ΑΜΚΑ, ΑΦΜ, ταυτότητα, ομάδα αίματος',
  account: 'Αναφορά, αποσύνδεση, διαγραφή',
};

export default function Dashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [caseId, setCaseId] = useState('');
  const [caseLoadError, setCaseLoadError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [signupNotice, setSignupNotice] = useState('');
  const [activeTab, setActiveTab] = useState<Section>('home');
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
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
        setSessionChecked(true);
        return;
      }

      const { data } = await supabase.auth.getSession();
      setIsLoggedIn(!!data.session);
      setSessionChecked(true);

      if (data.session) {
        // Η υπόθεση φορτώνεται από τον server (με έλεγχο του token), όχι από τον browser.
        const res = await fetch('/api/my-case', {
          headers: { Authorization: `Bearer ${data.session.access_token}` },
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          setCaseLoadError(greekError(body.error, 'Δεν φορτώθηκε η υπόθεση'));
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
    setSignupNotice('');

    try {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setSignupNotice('Ελέγξτε το email σας για τον σύνδεσμο επιβεβαίωσης.');
      setEmail('');
      setPassword('');
    } catch (err) {
      setError(greekError(err, 'Η εγγραφή απέτυχε'));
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
      setError(greekError(err, 'Η σύνδεση απέτυχε'));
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
      setDeleteError(greekError(err, 'Η διαγραφή απέτυχε'));
      setIsDeleting(false);
    }
  };

  if (!sessionChecked) {
    return (
      <main className="min-h-screen bg-paper">
        <div className="mx-auto max-w-xl space-y-4 px-4 pt-16">
          <SkeletonList />
        </div>
      </main>
    );
  }

  // Login Screen
  if (!isLoggedIn) {
    return (
      <AuthShell title="Είσοδος">
        <form onSubmit={handleSignIn} className="space-y-4">
          <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextField
            label="Κωδικός πρόσβασης"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="flex gap-2">
            <Button type="submit" className="flex-1" disabled={isLoading || !email || !password}>
              {isLoading ? 'Περιμένετε...' : 'Σύνδεση'}
            </Button>
            <Button variant="secondary" className="flex-1" onClick={handleSignUp} disabled={isLoading || !email || !password}>
              Εγγραφή
            </Button>
          </div>
        </form>

        {error && <Notice tone="error">{error}</Notice>}
        {signupNotice && <Notice tone="success">{signupNotice}</Notice>}

        <Button variant="text" block onClick={handleDemoMode}>
          Άνοιγμα του demo
        </Button>
      </AuthShell>
    );
  }

  const isSub = MORE.includes(activeTab);

  const openSection = (s: Section) => {
    if (s === 'calendar') setCalendarView('month');
    setActiveTab(s);
    window.scrollTo(0, 0);
  };

  // Από την αρχική: τα αιτήματα ανταλλαγής ζουν μέσα στο ημερολόγιο.
  const openFromHome = (target: HomeTarget) => {
    setCalendarView(target === 'swaps' ? 'requests' : 'month');
    setActiveTab(target === 'swaps' ? 'calendar' : target);
    window.scrollTo(0, 0);
  };

  // Dashboard
  return (
    <main className="min-h-screen bg-paper pb-24">
      <header className="sticky top-0 z-30 bg-paper">
        <div className="mx-auto flex h-16 max-w-xl items-center gap-2 px-4">
          {isSub && (
            <button type="button" onClick={() => openSection('more')} aria-label="Πίσω" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl hover:bg-sand">
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[22px] leading-7 font-bold">{SECTION_LABELS[activeTab]}</h1>
            {isDemoMode && <p className="text-xs font-semibold text-warn">Δοκιμαστική λειτουργία</p>}
          </div>
          {activeTab === 'home' && (
            <p className="text-xs font-semibold text-muted">
              {new Date().toLocaleDateString('el-GR', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-xl px-4 pt-1">
        {!caseId ? (
          caseLoadError ? (
            <div className="space-y-4">
              <Notice tone="error">Σφάλμα φόρτωσης: {caseLoadError}</Notice>
              <Button block onClick={() => window.location.reload()}>
                Δοκιμή ξανά
              </Button>
            </div>
          ) : (
            <SkeletonList />
          )
        ) : (
          <>
            {activeTab === 'home' && <HomeView caseId={caseId} isDemoMode={isDemoMode} onOpen={openFromHome} />}
            {activeTab === 'calendar' && (
              <CalendarSection caseId={caseId} isDemoMode={isDemoMode} view={calendarView} onViewChange={setCalendarView} />
            )}
            {activeTab === 'expenses' && <ExpenseTracker caseId={caseId} />}
            {activeTab === 'messages' && <ChatView caseId={caseId} isDemoMode={isDemoMode} />}
            {activeTab === 'infobank' && <ChildInfoBank caseId={caseId} />}
            {activeTab === 'more' && (
              <List>
                {MORE.map((s) => {
                  const Icon = SECTION_ICONS[s];
                  return (
                    <ListRow
                      key={s}
                      leading={<Icon className="h-5 w-5 flex-none text-muted" aria-hidden="true" />}
                      title={SECTION_LABELS[s]}
                      text={MORE_TEXT[s]}
                      onClick={() => openSection(s)}
                    />
                  );
                })}
              </List>
            )}
            {activeTab === 'account' && (
              <div className="space-y-6">
                <Surface className="space-y-2 p-4">
                  <CourtReportExport caseId={caseId} />
                  <Button variant="secondary" block onClick={handleSignOut}>
                    Αποσύνδεση
                  </Button>
                </Surface>
                {!isDemoMode && (
                  <Surface className="space-y-3 p-4">
                    <h2 className="font-semibold">Διαγραφή λογαριασμού</h2>
                    <p className="text-sm text-muted">
                      Διαγράφονται ο λογαριασμός σας, το όνομά σας, τα μηνύματα, τα έξοδα και τα αιτήματά σας. Το εγκεκριμένο
                      πρόγραμμα φύλαξης παραμένει ως ιστορικό για τον άλλο γονέα.
                    </p>
                    <TextField
                      label="Για επιβεβαίωση γράψτε ΔΙΑΓΡΑΦΗ"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      disabled={isDeleting}
                    />
                    <Button variant="dangerSolid" block onClick={handleDeleteAccount} disabled={deleteConfirmText !== 'ΔΙΑΓΡΑΦΗ' || isDeleting}>
                      {isDeleting ? 'Διαγραφή...' : 'Διαγραφή λογαριασμού'}
                    </Button>
                    {deleteError && <Notice tone="error">{deleteError}</Notice>}
                  </Surface>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-xl">
          {TABS.map((s) => {
            const Icon = SECTION_ICONS[s];
            const active = activeTab === s || (s === 'more' && isSub);
            return (
              <li key={s} className="flex-auto">
                <button
                  type="button"
                  onClick={() => openSection(s)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 border-t-2 text-xs ${
                    active ? 'border-ink font-bold text-ink' : 'border-transparent font-medium text-muted'
                  }`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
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

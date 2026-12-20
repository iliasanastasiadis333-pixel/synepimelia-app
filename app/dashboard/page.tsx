'use client';

import { ArrowLeft, CalendarDays, FileDown, FileText, FolderHeart, House, LayoutGrid, MessageCircle, NotebookPen, Settings, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { CalendarSection, type CalendarView } from '@/components/CalendarSection';
import { HomeView, type HomeTarget } from '@/components/HomeView';
import { ExpenseTracker } from '@/components/ExpenseTracker';
import { ChildInfoBank, type Child } from '@/components/ChildInfoBank';
import { ChildAvatar } from '@/components/child/ChildAvatar';
import { ChatView } from '@/components/ChatView';
import { useKeyboardOpen } from '@/components/chat/useKeyboardOpen';
import { InviteCard } from '@/components/InviteCard';
import { PullToRefresh } from '@/components/PullToRefresh';
import { ExportReport } from '@/components/ExportReport';
import { Journal } from '@/components/Journal';
import { QuickAdd, type QuickAction } from '@/components/QuickAdd';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Field';
import { SkeletonList } from '@/components/ui/Loading';
import { Notice } from '@/components/ui/Notice';
import { List, ListRow, Surface } from '@/components/ui/Surface';
import { DEMO_ACCOUNT, DEMO_CHILD } from '@/lib/demo';
import { greekError } from '@/lib/errors';
import { registerPush, unregisterPush } from '@/lib/push';
import { BootScreen } from '@/components/BootScreen';
import { bootDone } from '@/lib/boot';

type Section = 'home' | 'calendar' | 'expenses' | 'messages' | 'more' | 'infobank' | 'journal' | 'export' | 'account';

const SECTION_LABELS: Record<Section, string> = {
  home: 'Αρχική',
  calendar: 'Ημερολόγιο',
  expenses: 'Έξοδα',
  messages: 'Μηνύματα',
  more: 'Περισσότερα',
  infobank: 'Φάκελος παιδιού',
  journal: 'Οι σημειώσεις μου',
  export: 'Εξαγωγή σε PDF',
  account: 'Λογαριασμός',
};

const SECTION_ICONS: Record<Section, typeof MessageCircle> = {
  home: House,
  calendar: CalendarDays,
  expenses: Wallet,
  messages: MessageCircle,
  more: LayoutGrid,
  infobank: FolderHeart,
  journal: NotebookPen,
  export: FileDown,
  account: Settings,
};

const TABS: Section[] = ['home', 'calendar', 'expenses', 'messages', 'more'];
const MORE: Section[] = ['infobank', 'journal', 'export', 'account'];
const MORE_TEXT: Partial<Record<Section, string>> = {
  infobank: 'Φωτογραφία, στοιχεία, υγεία, τηλέφωνα',
  journal: 'Προσωπικές, τις βλέπετε μόνο εσείς',
  export: 'Αναφορά για δικηγόρο ή δικαστήριο',
  account: 'Τα στοιχεία σας, απόρρητο, αποσύνδεση',
};
const ROLE_LABELS = { mother: 'Μητέρα', father: 'Πατέρας' };
const LEGAL_LINKS = [
  ['/privacy', 'Πολιτική απορρήτου'],
  ['/terms', 'Όροι χρήσης'],
];

interface Account {
  name: string;
  role: 'mother' | 'father' | null;
  email: string;
}

export default function Dashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [caseId, setCaseId] = useState('');
  const [caseLoadError, setCaseLoadError] = useState('');
  const [child, setChild] = useState<Child | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [activeTab, setActiveTab] = useState<Section>('home');
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const keyboardOpen = useKeyboardOpen();
  // Από το «+» της αρχικής: η οθόνη ανοίγει κατευθείαν τη νέα φόρμα.
  const [startNew, setStartNew] = useState(false);
  // Η οθόνη ανοίγματος μένει ώσπου να φορτώσει η αρχική (το πολύ 6 δευτερόλεπτα).
  const [homeReady, setHomeReady] = useState(false);
  const [bootGone, setBootGone] = useState(false);
  const onHomeReady = useCallback(() => setHomeReady(true), []);
  const booted = homeReady || !!caseLoadError;

  useEffect(() => {
    if (!sessionChecked || !isLoggedIn) return;
    const timer = setTimeout(() => setHomeReady(true), 6000);
    return () => clearTimeout(timer);
  }, [sessionChecked, isLoggedIn]);

  useEffect(() => {
    if (!booted) return;
    bootDone();
    const timer = setTimeout(() => setBootGone(true), 300);
    return () => clearTimeout(timer);
  }, [booted]);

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
        setChild(DEMO_CHILD);
        setAccount(DEMO_ACCOUNT);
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
        setChild(body.child);
        setAccount(body.account);
        setCaseId(body.caseId);
        registerPush().catch(console.error);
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

  const handleSignOut = async () => {
    localStorage.removeItem('demo_mode');
    setIsDemoMode(false);
    if (!isDemoMode) {
      await unregisterPush().catch(console.error);
      await supabase.auth.signOut();
    }
    setCaseId('');
    setIsLoggedIn(false);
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

  // Η σύνδεση γίνεται σε μία μόνο οθόνη, το /login (και μετά την αποσύνδεση).
  useEffect(() => {
    if (sessionChecked && !isLoggedIn) window.location.replace('/login');
  }, [sessionChecked, isLoggedIn]);

  if (!sessionChecked || !isLoggedIn) return <BootScreen />;

  const isSub = MORE.includes(activeTab);
  // Η συνομιλία πιάνει όλη την οθόνη· όσο γράφουμε, φεύγουν και οι καρτέλες για να χωρά.
  const isChat = activeTab === 'messages';
  const typingInChat = isChat && keyboardOpen;

  const openSection = (s: Section) => {
    setStartNew(false);
    if (s === 'calendar') setCalendarView('month');
    setActiveTab(s);
    window.scrollTo(0, 0);
  };

  // Από την αρχική: τα αιτήματα ανταλλαγής ζουν μέσα στο ημερολόγιο.
  const openFromHome = (target: HomeTarget) => {
    setStartNew(false);
    setCalendarView(target === 'swaps' ? 'requests' : 'month');
    setActiveTab(target === 'swaps' ? 'calendar' : target);
    window.scrollTo(0, 0);
  };

  const quickAdd = (action: QuickAction) => {
    const section: Section = action === 'expense' ? 'expenses' : action === 'message' ? 'messages' : action === 'note' ? 'journal' : 'calendar';
    openSection(section);
    setStartNew(action === 'expense' || action === 'note');
  };

  // Dashboard
  return (
    <main
      className={
        isChat
          ? `flex h-dvh flex-col overflow-hidden bg-paper ${typingInChat ? '' : 'pb-[calc(65px+env(safe-area-inset-bottom))]'}`
          : 'min-h-screen bg-paper pb-24'
      }
    >
      {!bootGone && <BootScreen leaving={booted} />}
      <PullToRefresh disabled={activeTab === 'messages'} />
      <header className="sticky top-0 z-30 flex-none bg-paper">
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

      <div className={isChat && caseId ? 'mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col' : 'mx-auto w-full max-w-xl px-4 pt-1'}>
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
            {activeTab === 'home' && <HomeView caseId={caseId} childName={child?.name} isDemoMode={isDemoMode} onOpen={openFromHome} onReady={onHomeReady} />}
            {activeTab === 'calendar' && (
              <CalendarSection caseId={caseId} isDemoMode={isDemoMode} view={calendarView} onViewChange={setCalendarView} />
            )}
            {activeTab === 'expenses' && <ExpenseTracker caseId={caseId} startNew={startNew} />}
            {activeTab === 'journal' && <Journal caseId={caseId} isDemoMode={isDemoMode} startNew={startNew} />}
            {activeTab === 'export' && <ExportReport caseId={caseId} isDemoMode={isDemoMode} />}
            {activeTab === 'home' && <QuickAdd onPick={quickAdd} />}
            {activeTab === 'messages' && <ChatView caseId={caseId} isDemoMode={isDemoMode} typing={typingInChat} />}
            {activeTab === 'infobank' && <ChildInfoBank caseId={caseId} child={child} />}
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
                {account && (
                  <Surface className="flex items-center gap-4 p-4">
                    <ChildAvatar name={account.name || account.email} url={null} size={56} />
                    <div className="min-w-0">
                      <p className="text-lg font-bold break-words">{account.name || 'Χωρίς όνομα'}</p>
                      {account.role && <p className="text-sm text-muted">{ROLE_LABELS[account.role]}</p>}
                      <p className="mt-1 text-sm break-all text-muted">{account.email}</p>
                    </div>
                  </Surface>
                )}
                <InviteCard caseId={caseId} isDemoMode={isDemoMode} />
                <List>
                  {LEGAL_LINKS.map(([href, label]) => (
                    <li key={href}>
                      <Link href={href} className="flex min-h-14 items-center gap-3 px-4 py-3 font-semibold hover:bg-paper">
                        <FileText className="h-5 w-5 flex-none text-muted" aria-hidden="true" />
                        {label}
                      </Link>
                    </li>
                  ))}
                </List>
                <Button variant="secondary" block onClick={handleSignOut}>
                  Αποσύνδεση
                </Button>
                {!isDemoMode && (
                  <Surface className="space-y-3 p-4">
                    <h2 className="font-semibold">Διαγραφή λογαριασμού</h2>
                    <p className="text-sm text-muted">
                      Διαγράφονται ο λογαριασμός σας, το όνομά σας, τα μηνύματα (και οι φωτογραφίες και τα φωνητικά), τα έξοδα, οι σημειώσεις σας και τα αιτήματα που δεν εγκρίθηκαν. Το
                      πρόγραμμα φύλαξης και οι εγκεκριμένες ανταλλαγές παραμένουν ως ιστορικό για τον άλλο γονέα.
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

      <nav hidden={typingInChat} className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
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

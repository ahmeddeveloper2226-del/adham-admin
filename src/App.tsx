import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  NotebookPen,
  Pencil,
  Table2,
  UserRound,
  Users,
} from 'lucide-react';
import { DumbbellBackground } from './components/DumbbellBackground';
import { LoginScreen } from './components/LoginScreen';
import { OverviewView } from './components/OverviewView';
import { TrackingView } from './components/TrackingView';
import { ProgramNotesView } from './components/ProgramNotesView';
import { PlanEditorView } from './components/PlanEditorView';
import { GeneralNotesView } from './components/GeneralNotesView';
import { useAdminAuth, useProgramNotes, useTrainees } from './hooks/useAdmin';
import { usePlanEditor } from './hooks/usePlanEditor';
import {
  TraineeRecord,
  findNextTrainingTarget,
  timeAgo,
  totalCompleted,
  traineeLabel,
} from './lib/progress';

type Tab = 'overview' | 'tracking' | 'edit' | 'program' | 'notes';

const TABS: Array<{ id: Tab; label: string; icon: typeof Table2 }> = [
  { id: 'overview', label: 'نظرة عامة', icon: LayoutDashboard },
  { id: 'tracking', label: 'متابعة الأيام', icon: CalendarDays },
  { id: 'edit', label: 'تعديل الجدول', icon: Pencil },
  { id: 'program', label: 'ملاحظات الجدول', icon: Table2 },
  { id: 'notes', label: 'ملاحظات عامة', icon: NotebookPen },
];

function Avatar({ t, size = 'h-7 w-7' }: { t: TraineeRecord; size?: string }) {
  return t.photoURL ? (
    <img src={t.photoURL} alt="" referrerPolicy="no-referrer" className={`${size} rounded-full border border-slate-700`} />
  ) : (
    <span className={`${size} flex items-center justify-center rounded-full border border-slate-700 bg-[#0E172A] text-slate-400`}>
      <UserRound className="h-3.5 w-3.5" />
    </span>
  );
}

function TraineePicker({
  trainees,
  selected,
  onSelect,
}: {
  trainees: TraineeRecord[];
  selected: TraineeRecord;
  onSelect: (uid: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', close);
    return () => window.removeEventListener('pointerdown', close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-10 items-center gap-2 rounded-lg border border-slate-800 bg-[#0B1221]/92 px-2.5 text-sm font-semibold text-slate-100 transition-colors hover:border-sky-500/50"
      >
        <Avatar t={selected} />
        <span className="max-w-[180px] truncate">{traineeLabel(selected)}</span>
        {trainees.length > 1 && <ChevronDown className="h-4 w-4 text-slate-400" />}
      </button>
      <AnimatePresence>
        {open && trainees.length > 1 && (
          <motion.ul
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute top-12 right-0 z-40 w-80 overflow-hidden rounded-xl border border-slate-700/80 bg-[#0B1221] shadow-2xl"
          >
            {trainees.map((t) => (
              <li key={t.uid}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(t.uid);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-right transition-colors hover:bg-[#132038] ${
                    t.uid === selected.uid ? 'bg-sky-950/40' : ''
                  }`}
                >
                  <Avatar t={t} size="h-8 w-8" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-100">{traineeLabel(t)}</p>
                    <p className="text-xs text-slate-400">
                      {t.isAnonymous ? 'بدون حساب Google' : 'حساب Google'} · {timeAgo(t.updatedAt)}
                    </p>
                  </div>
                  <span className="font-num text-xs font-bold text-emerald-400">{totalCompleted(t)}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const { state, error, signIn, signOut } = useAdminAuth();
  const isAdmin = state.status === 'admin';
  const { trainees, loaded } = useTrainees(isAdmin);
  const notes = useProgramNotes(isAdmin);
  const planEditor = usePlanEditor(isAdmin);
  const { days } = planEditor.published;

  const [introReady, setIntroReady] = useState(false);
  const [tab, setTab] = useState<Tab>('overview');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [month, setMonth] = useState(1);
  const [day, setDay] = useState(1);
  const jumpedFor = useRef<string | null>(null);

  const trainee = trainees.find((t) => t.uid === selectedUid) ?? trainees[0] ?? null;

  // Open the tracking calendar on the trainee's current month the first time.
  useEffect(() => {
    if (!trainee || jumpedFor.current === trainee.uid) return;
    jumpedFor.current = trainee.uid;
    const next = findNextTrainingTarget(trainee.completedDays);
    setMonth(next.month);
    setDay(next.day);
  }, [trainee]);

  const handleIntro = useCallback(() => setIntroReady(true), []);

  return (
    <div className="relative min-h-screen bg-[#070B14] text-slate-100">
      <DumbbellBackground onIntroComplete={handleIntro} />

      {!isAdmin ? (
        introReady && (
          <LoginScreen
            mode={state.status === 'denied' ? 'denied' : state.status === 'loading' ? 'loading' : 'signed-out'}
            user={state.status === 'denied' ? state.user : undefined}
            error={error}
            onSignIn={signIn}
            onSignOut={signOut}
          />
        )
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={introReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex min-h-screen flex-col"
        >
          <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#070B14]/90">
            <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-3 px-4 py-3.5 sm:gap-8 sm:px-6">
              <span className="text-base font-extrabold tracking-tight whitespace-nowrap text-slate-50 sm:text-lg">
                لوحة تحكم الكوتش
              </span>
              <nav className="flex items-center gap-3 overflow-x-auto overflow-y-hidden [scrollbar-width:none] sm:gap-6" aria-label="أقسام اللوحة">
                {TABS.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTab(id)}
                      aria-label={label}
                      className={`relative flex shrink-0 items-center gap-1.5 py-1 text-sm font-semibold whitespace-nowrap transition-colors ${
                        active ? 'text-sky-400' : 'text-slate-400 hover:text-slate-100'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span className="hidden md:inline">{label}</span>
                      {active && (
                        <motion.span
                          layoutId="admin-nav-underline"
                          transition={{ type: 'spring', stiffness: 520, damping: 38 }}
                          className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-sky-400"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>
              <button
                type="button"
                onClick={() => void signOut()}
                title={state.user.email ?? ''}
                className="flex h-9 shrink-0 items-center gap-2 rounded-lg border border-slate-800 bg-[#070B14] px-3 text-xs font-semibold text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">خروج</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
            <div className="mb-6 flex flex-col justify-between gap-3 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold text-sky-400">
                  متابعة اللاعب · <span className="font-en">Ahmed</span>
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-slate-50 sm:text-3xl">
                  {TABS.find((t) => t.id === tab)?.label}
                </h2>
              </div>
              {trainee && (tab === 'overview' || tab === 'tracking') && (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Users className="h-4 w-4" />
                  <TraineePicker trainees={trainees} selected={trainee} onSelect={setSelectedUid} />
                </div>
              )}
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {tab === 'edit' ? (
                  <PlanEditorView editor={planEditor} notedDays={Object.keys(notes.dayNotes)} />
                ) : tab === 'program' ? (
                  <ProgramNotesView notes={notes} days={days} />
                ) : tab === 'notes' ? (
                  <GeneralNotesView notes={notes} />
                ) : !trainee ? (
                  <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/92 px-6 py-14 text-center">
                    <p className="text-lg font-bold text-slate-100">
                      {loaded ? 'لا يوجد تقدم مسجل بعد' : 'جاري التحميل…'}
                    </p>
                    {loaded && (
                      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-400">
                        سيظهر تقدم أحمد هنا تلقائياً أول ما يفتح موقعه ويسجّل أي تمرين. يمكنك من الآن إضافة
                        ملاحظات على الجدول وملاحظات عامة.
                      </p>
                    )}
                  </div>
                ) : tab === 'overview' ? (
                  <OverviewView
                    trainee={trainee}
                    days={days}
                    onOpenDay={(m, d) => {
                      setMonth(m);
                      setDay(d);
                      setTab('tracking');
                    }}
                  />
                ) : (
                  <TrackingView
                    trainee={trainee}
                    days={days}
                    notes={notes}
                    month={month}
                    day={day}
                    onChangeMonth={(m) => {
                      setMonth(m);
                      setDay(1);
                    }}
                    onSelectDay={setDay}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="border-t border-slate-800/90 bg-[#070B14]/90">
            <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 py-5 text-sm sm:flex-row sm:px-6">
              <p className="text-xs text-slate-400">لوحة متابعة برنامج أحمد — كل التعديلات تظهر له مباشرة</p>
              <p className="font-en text-base font-bold tracking-wide text-slate-100">
                Coach: <span className="text-sky-400">Adham</span>
              </p>
            </div>
          </footer>
        </motion.div>
      )}
    </div>
  );
}

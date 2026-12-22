import { ReactNode, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowUp,
  BedDouble,
  Copy,
  Dumbbell,
  History,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Undo2,
  Upload,
} from 'lucide-react';
import { Exercise, WorkoutDay } from '../data/workoutPlan';
import { DEFAULT_PLAN, SiteTexts, resolveMachine } from '../lib/plan';
import { PlanConflictError, PlanEditorApi } from '../hooks/usePlanEditor';
import { ExerciseEditor } from './ExerciseEditor';

const INPUT =
  'w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none';
const ICON_BUTTON =
  'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#132038] hover:text-sky-300 disabled:pointer-events-none disabled:opacity-30';

const ORDINALS = [
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
  'العاشر',
].map((o) => `اليوم ${o}`);

/** "اليوم الأول"-style titles follow the day's position; custom titles are kept. */
function renumberTitles(days: WorkoutDay[]): WorkoutDay[] {
  return days.map((d, i) =>
    ORDINALS.includes(d.titleAr.trim()) ? { ...d, titleAr: ORDINALS[i] ?? `اليوم ${i + 1}` } : d,
  );
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

const newExerciseId = () => `ex_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

const TEXT_FIELDS: Array<{ key: keyof SiteTexts; label: string }> = [
  { key: 'brand', label: 'اسم الموقع أعلى الصفحة' },
  { key: 'heroTitle', label: 'العنوان الكبير' },
  { key: 'system', label: 'وصف النظام' },
  { key: 'split', label: 'وصف أيام التدريب والراحة' },
  { key: 'tableTitle', label: 'عنوان الجدول' },
  { key: 'tableSubtitle', label: 'الشرح تحت عنوان الجدول' },
  { key: 'footer', label: 'النص أسفل الموقع' },
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      {children}
    </label>
  );
}

function SetsInput({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (n: number) => void;
}) {
  return (
    <Field label={label}>
      <input
        type="number"
        min={0}
        max={99}
        value={value}
        onFocus={(e) => e.target.select()}
        onChange={(e) =>
          onChange(Math.min(99, Math.max(0, Math.floor(Number(e.target.value)) || 0)))
        }
        className={`${INPUT} font-num text-center`}
      />
    </Field>
  );
}

interface PlanEditorViewProps {
  editor: PlanEditorApi;
  /** Day numbers that already carry a coach note, so a new day never inherits one. */
  notedDays: string[];
}

export function PlanEditorView({ editor, notedDays }: PlanEditorViewProps) {
  const { plan, edit } = editor;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showTexts, setShowTexts] = useState(false);
  const [confirmDay, setConfirmDay] = useState<number | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [message, setMessage] = useState<'saved' | 'failed' | 'conflict' | null>(null);

  if (editor.status !== 'ready') {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800/90 bg-[#0B1221]/92 px-6 py-14 text-sm text-slate-400">
        {editor.status === 'loading' ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
            جاري تحميل الجدول…
          </>
        ) : (
          'تعذّر تحميل الجدول — تأكد من الاتصال وأعد تحميل الصفحة'
        )}
      </div>
    );
  }

  const setDays = (change: (days: WorkoutDay[]) => WorkoutDay[], key?: string) =>
    edit((p) => ({ ...p, days: change(p.days) }), key);

  const patchDay = (dayNumber: number, patch: Partial<WorkoutDay>, key?: string) =>
    setDays((days) => days.map((d) => (d.dayNumber === dayNumber ? { ...d, ...patch } : d)), key);

  const setExercises = (
    dayNumber: number,
    change: (list: Exercise[]) => Exercise[],
    key?: string,
  ) =>
    setDays(
      (days) =>
        days.map((d) =>
          d.dayNumber === dayNumber
            ? { ...d, exercises: change(d.exercises).map((e, i) => ({ ...e, order: i + 1 })) }
            : d,
        ),
      key,
    );

  const patchExercise = (id: string, patch: Partial<Exercise>, key?: string) =>
    setDays(
      (days) =>
        days.map((d) => ({
          ...d,
          exercises: d.exercises.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        })),
      key,
    );

  const moveToDay = (id: string, target: number) =>
    setDays((days) => {
      const exercise = days.flatMap((d) => d.exercises).find((e) => e.id === id);
      if (!exercise) return days;
      return days.map((d) => {
        const rest = d.exercises.filter((e) => e.id !== id);
        const list = d.dayNumber === target ? [...rest, exercise] : rest;
        return { ...d, exercises: list.map((e, i) => ({ ...e, order: i + 1 })) };
      });
    });

  const addExercise = (dayNumber: number) => {
    const id = newExerciseId();
    setExercises(dayNumber, (list) => [
      ...list,
      {
        id,
        order: list.length + 1,
        nameAr: 'تمرين جديد',
        nameEn: '',
        warmupSets: 1,
        workingSets: 3,
        intensityNoteAr: 'للفشل',
        machineId: 'incline_chest_press',
        custom: {
          image: 'builtin:chest_press',
          videos: [],
          nameAr: '',
          nameEn: '',
          stationTypeAr: '',
          targetMusclesAr: '',
          setupCueAr: '',
          executionCueAr: '',
        },
      },
    ]);
    setEditingId(id);
  };

  const addDay = () =>
    setDays((days) => [
      ...days,
      {
        dayNumber: Math.max(0, ...days.map((d) => d.dayNumber), ...notedDays.map(Number)) + 1,
        titleAr: ORDINALS[days.length] ?? `اليوم ${days.length + 1}`,
        titleEn: 'New',
        splitLabelAr: '',
        isRestDay: false,
        restDescriptionAr: '',
        exercises: [],
      },
    ]);

  const publish = async (overwrite = false) => {
    setPublishing(true);
    setMessage(null);
    try {
      await editor.publish(overwrite);
      setMessage('saved');
      window.setTimeout(() => setMessage((m) => (m === 'saved' ? null : m)), 2500);
    } catch (e) {
      setMessage(e instanceof PlanConflictError ? 'conflict' : 'failed');
    } finally {
      setPublishing(false);
    }
  };

  const editing = plan.days
    .flatMap((day) => day.exercises.map((exercise) => ({ day, exercise })))
    .find((x) => x.exercise.id === editingId);

  return (
    <section className="space-y-6 pb-24">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0B1221]/92 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-50 sm:text-2xl">تعديل الجدول والتمارين</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            عدّل أو أضف أو احذف أي حاجة — التعديلات لا تظهر لأحمد إلا بعد الضغط على «نشر»
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { icon: Type, label: 'نصوص الموقع', run: () => setShowTexts((v) => !v), show: true },
            {
              icon: History,
              label: 'استرجاع النسخة السابقة',
              run: () => editor.previous && editor.restore(editor.previous),
              show: editor.previous !== null,
            },
            {
              icon: RotateCcw,
              label: 'استرجاع الجدول الأصلي',
              run: () => editor.restore(DEFAULT_PLAN),
              show: plan.version > 0 || editor.dirty,
            },
          ]
            .filter((b) => b.show)
            .map(({ icon: Icon, label, run }) => (
              <button
                key={label}
                type="button"
                onClick={run}
                className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-[#070B14] px-3 text-xs font-semibold whitespace-nowrap text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300"
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
        </div>
      </div>

      {showTexts && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800/90 bg-[#0B1221]/92 p-4 sm:grid-cols-2 sm:p-5"
        >
          {TEXT_FIELDS.map(({ key, label }) => (
            <Field key={key} label={label}>
              <input
                value={plan.texts[key]}
                onChange={(e) =>
                  edit(
                    (p) => ({ ...p, texts: { ...p.texts, [key]: e.target.value } }),
                    `text:${key}`,
                  )
                }
                className={INPUT}
              />
            </Field>
          ))}
        </motion.div>
      )}

      {plan.days.map((day, dayIndex) => (
        <motion.article
          key={day.dayNumber}
          layout="position"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B1221]/92"
        >
          <div className="space-y-3 border-b border-slate-800/90 bg-[#0E172A] px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex min-w-0 items-baseline gap-2 text-lg font-bold text-slate-50">
                <span className="truncate">{day.titleAr || 'يوم بدون اسم'}</span>
                <span className="font-en truncate text-sky-400">{day.titleEn}</span>
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-pressed={day.isRestDay}
                  onClick={() => patchDay(day.dayNumber, { isRestDay: !day.isRestDay })}
                  className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                    day.isRestDay
                      ? 'border-sky-500/50 bg-sky-950/60 text-sky-300'
                      : 'border-slate-700 text-slate-300 hover:border-sky-500/50'
                  }`}
                >
                  {day.isRestDay ? (
                    <BedDouble className="h-3.5 w-3.5" />
                  ) : (
                    <Dumbbell className="h-3.5 w-3.5" />
                  )}
                  {day.isRestDay ? 'يوم راحة' : 'يوم تدريب'}
                </button>
                <button
                  type="button"
                  aria-label={`نقل ${day.titleAr} لأعلى`}
                  disabled={dayIndex === 0}
                  onClick={() =>
                    setDays((days) => renumberTitles(move(days, dayIndex, dayIndex - 1)))
                  }
                  className={ICON_BUTTON}
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`نقل ${day.titleAr} لأسفل`}
                  disabled={dayIndex === plan.days.length - 1}
                  onClick={() =>
                    setDays((days) => renumberTitles(move(days, dayIndex, dayIndex + 1)))
                  }
                  className={ICON_BUTTON}
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={`حذف ${day.titleAr}`}
                  disabled={plan.days.length === 1}
                  onClick={() => setConfirmDay(day.dayNumber)}
                  className={`${ICON_BUTTON} hover:text-rose-300`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {confirmDay === day.dayNumber && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-[#070B14] px-3 py-2.5">
                <p className="text-xs leading-relaxed text-slate-200">
                  حذف اليوم بكل تمارينه؟ الجدول يتكرر على الشهر، فالأيام اللي بعده في التقويم هتتحرك.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDay(null)}
                    className="h-8 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDays((days) =>
                        renumberTitles(days.filter((d) => d.dayNumber !== day.dayNumber)),
                      );
                      setConfirmDay(null);
                    }}
                    className="h-8 rounded-lg bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    حذف اليوم
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field label="اسم اليوم">
                <input
                  value={day.titleAr}
                  onChange={(e) =>
                    patchDay(day.dayNumber, { titleAr: e.target.value }, `ar:${day.dayNumber}`)
                  }
                  className={INPUT}
                />
              </Field>
              <Field label="الاسم بالإنجليزي">
                <input
                  dir="ltr"
                  value={day.titleEn}
                  onChange={(e) =>
                    patchDay(day.dayNumber, { titleEn: e.target.value }, `en:${day.dayNumber}`)
                  }
                  className={INPUT}
                />
              </Field>
              <div className="col-span-2">
                <Field label="وصف اليوم">
                  <input
                    value={day.splitLabelAr}
                    onChange={(e) =>
                      patchDay(
                        day.dayNumber,
                        { splitLabelAr: e.target.value },
                        `split:${day.dayNumber}`,
                      )
                    }
                    className={INPUT}
                  />
                </Field>
              </div>
            </div>
          </div>

          {day.isRestDay ? (
            <div className="space-y-2 px-4 py-4 sm:px-5">
              <Field label="نص يوم الراحة">
                <textarea
                  rows={3}
                  value={day.restDescriptionAr ?? ''}
                  onChange={(e) =>
                    patchDay(
                      day.dayNumber,
                      { restDescriptionAr: e.target.value },
                      `rest:${day.dayNumber}`,
                    )
                  }
                  className={`${INPUT} resize-y leading-relaxed`}
                />
              </Field>
              {day.exercises.length > 0 && (
                <p className="text-xs text-slate-400">
                  تمارين هذا اليوم مخفية ({day.exercises.length}) وترجع لو رجّعته يوم تدريب.
                </p>
              )}
            </div>
          ) : (
            <>
              <ul className="divide-y divide-slate-800/70">
                {day.exercises.map((ex, i) => (
                  <motion.li
                    key={ex.id}
                    layout="position"
                    className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-end"
                  >
                    <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-[minmax(0,5fr)_5.5rem_5.5rem_minmax(0,5fr)]">
                      <div className="col-span-2 lg:col-span-1">
                        <Field label={`التمرين ${i + 1}`}>
                          <input
                            value={ex.nameAr}
                            onChange={(e) =>
                              patchExercise(ex.id, { nameAr: e.target.value }, `name:${ex.id}`)
                            }
                            className={`${INPUT} font-semibold`}
                          />
                        </Field>
                      </div>
                      <SetsInput
                        label="التسخين"
                        value={ex.warmupSets}
                        onChange={(n) => patchExercise(ex.id, { warmupSets: n }, `warm:${ex.id}`)}
                      />
                      <SetsInput
                        label="المجاميع"
                        value={ex.workingSets}
                        onChange={(n) => patchExercise(ex.id, { workingSets: n }, `work:${ex.id}`)}
                      />
                      <div className="col-span-2 lg:col-span-1">
                        <Field label="الشدة">
                          <input
                            value={ex.intensityNoteAr}
                            onChange={(e) =>
                              patchExercise(
                                ex.id,
                                { intensityNoteAr: e.target.value },
                                `note:${ex.id}`,
                              )
                            }
                            className={INPUT}
                          />
                        </Field>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 lg:pb-0.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(ex.id)}
                        className="ml-1 flex h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070B14] px-2.5 text-xs font-semibold whitespace-nowrap text-slate-200 transition-colors hover:border-sky-500/60 hover:text-sky-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        الصورة والشرح
                      </button>
                      <button
                        type="button"
                        aria-label={`نقل ${ex.nameAr} لأعلى`}
                        disabled={i === 0}
                        onClick={() => setExercises(day.dayNumber, (l) => move(l, i, i - 1))}
                        className={ICON_BUTTON}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`نقل ${ex.nameAr} لأسفل`}
                        disabled={i === day.exercises.length - 1}
                        onClick={() => setExercises(day.dayNumber, (l) => move(l, i, i + 1))}
                        className={ICON_BUTTON}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`نسخ ${ex.nameAr}`}
                        onClick={() =>
                          setExercises(day.dayNumber, (l) => [
                            ...l.slice(0, i + 1),
                            { ...ex, id: newExerciseId() },
                            ...l.slice(i + 1),
                          ])
                        }
                        className={ICON_BUTTON}
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`حذف ${ex.nameAr}`}
                        onClick={() =>
                          setExercises(day.dayNumber, (l) => l.filter((e) => e.id !== ex.id))
                        }
                        className={`${ICON_BUTTON} hover:text-rose-300`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </ul>
              <div className="border-t border-slate-800/70 px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => addExercise(day.dayNumber)}
                  className="flex h-9 items-center gap-1.5 text-xs font-semibold text-sky-400 transition-colors hover:text-sky-300"
                >
                  <Plus className="h-4 w-4" />
                  إضافة تمرين
                </button>
              </div>
            </>
          )}
        </motion.article>
      ))}

      <button
        type="button"
        onClick={addDay}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-[#0B1221]/80 text-sm font-semibold text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300"
      >
        <Plus className="h-4 w-4" />
        إضافة يوم
      </button>

      {/* Publish bar */}
      <AnimatePresence>
        {(editor.dirty || message === 'saved') && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 34 }}
            className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-700/80 bg-[#0B1221]"
          >
            <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <p role="status" className="text-sm font-semibold text-slate-200">
                {!editor.dirty
                  ? 'تم النشر — التعديلات ظهرت لأحمد'
                  : message === 'failed'
                    ? 'تعذّر النشر — تأكد من الاتصال وحاول مرة أخرى'
                    : message === 'conflict' || editor.outdated
                      ? 'أدمن آخر نشر تعديلات بعد ما بدأت'
                      : 'عندك تعديلات لم تُنشر بعد'}
              </p>
              {editor.dirty && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={editor.undo}
                    disabled={!editor.canUndo || publishing}
                    className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-white disabled:opacity-40"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    تراجع
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => {
                      setMessage(null);
                      editor.discard();
                    }}
                    className="h-9 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-white"
                  >
                    {editor.outdated ? 'إلغاء تعديلاتي وعرض الأحدث' : 'إلغاء التعديلات'}
                  </button>
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={() => void publish(editor.outdated)}
                    className="flex h-9 items-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60"
                  >
                    {publishing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {editor.outdated ? 'نشر نسختي بدلها' : 'نشر'}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ExerciseEditor
        exercise={editing?.exercise ?? null}
        day={editing?.day ?? null}
        days={plan.days}
        onChange={(patch, key) => editing && patchExercise(editing.exercise.id, patch, key)}
        onChangeMachine={(patch, key) =>
          editing &&
          patchExercise(
            editing.exercise.id,
            { custom: { ...editing.exercise.custom, ...patch } },
            key,
          )
        }
        onMoveToDay={(n) => editing && moveToDay(editing.exercise.id, n)}
        machine={editing ? resolveMachine(editing.exercise) : null}
        onClose={() => setEditingId(null)}
      />
    </section>
  );
}

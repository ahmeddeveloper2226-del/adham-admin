import { AnimatePresence, motion } from 'motion/react';
import {
  BedDouble,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDashed,
} from 'lucide-react';
import { WorkoutDay } from '../data/workoutPlan';
import { resolveMachine, shortDayLabel } from '../lib/plan';
import {
  TRAINING_DAYS_PER_MONTH,
  TraineeRecord,
  dayStatus,
  findNextTrainingTarget,
  getTrainingMonthName,
  monthCompleted,
} from '../lib/progress';
import { ProgramNotesApi } from '../hooks/useAdmin';
import { NoteEditor } from './NoteEditor';

interface TrackingViewProps {
  trainee: TraineeRecord | null;
  days: WorkoutDay[];
  notes: ProgramNotesApi;
  month: number;
  day: number;
  onChangeMonth: (m: number) => void;
  onSelectDay: (d: number) => void;
}

export function TrackingView({
  trainee,
  days,
  notes,
  month,
  day,
  onChangeMonth,
  onSelectDay,
}: TrackingViewProps) {
  const next = trainee ? findNextTrainingTarget(trainee.completedDays) : { month: 1, day: 1 };
  const done = trainee ? monthCompleted(trainee, month) : 0;
  const selected = dayStatus(days, trainee, month, day);
  const exDoneIds = trainee?.completedExercises[selected.key] ?? [];

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-800/90 bg-[#0B1221]/86 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-50 sm:text-2xl">
            {getTrainingMonthName(month)} — متابعة الأيام
          </h1>
          <p className="mt-0.5 text-sm text-slate-400">
            المنجز:{' '}
            <span className="font-num font-semibold text-emerald-400">
              {done}/{TRAINING_DAYS_PER_MONTH}
            </span>{' '}
            · المتبقي:{' '}
            <span className="font-num font-semibold text-sky-400">{TRAINING_DAYS_PER_MONTH - done}</span> يوم
          </p>
          <div className="mt-2.5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-slate-800/80">
            <motion.div
              className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-sky-500"
              initial={false}
              animate={{ width: `${(done / TRAINING_DAYS_PER_MONTH) * 100}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(Math.max(1, month - 1))}
            disabled={month <= 1}
            aria-label="الشهر السابق"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070B14] text-slate-300 transition-colors hover:border-slate-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              onChangeMonth(next.month);
              onSelectDay(next.day);
            }}
            className="h-10 rounded-lg border border-slate-800 bg-[#070B14] px-4 text-xs font-semibold text-slate-200 transition-colors hover:border-sky-500/50 hover:text-sky-300 whitespace-nowrap"
          >
            اليوم التالي لأحمد
          </button>
          <button
            type="button"
            onClick={() => onChangeMonth(month + 1)}
            aria-label="الشهر التالي"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#070B14] text-slate-300 transition-colors hover:border-slate-700 hover:text-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Day squares */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/86 p-4 sm:p-5 xl:col-span-5">
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-6 xl:grid-cols-5">
            {Array.from({ length: TRAINING_DAYS_PER_MONTH }, (_, i) => i + 1).map((d, i) => {
              const s = dayStatus(days, trainee, month, d);
              const isSel = d === day;
              const isNext = month === next.month && d === next.day;
              const hasNote = Boolean(notes.dateNotes[s.key]);
              return (
                <motion.button
                  key={`${month}-${d}`}
                  type="button"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  transition={{ duration: 0.3, delay: i * 0.01 }}
                  onClick={() => onSelectDay(d)}
                  className={`relative flex aspect-square flex-col justify-between rounded-xl border p-2 text-right transition-colors ${
                    isSel
                      ? 'border-sky-500 bg-sky-950/60 shadow-[0_0_0_1px_rgba(56,189,248,0.45)]'
                      : s.done
                        ? 'border-emerald-600/50 bg-emerald-950/25 hover:border-emerald-500'
                        : s.partial
                          ? 'border-amber-500/40 bg-amber-950/15 hover:border-amber-400'
                          : s.workout.isRestDay
                            ? 'border-slate-800/80 bg-[#080D18] hover:border-slate-700'
                            : 'border-slate-800 bg-[#0E172A] hover:border-sky-500/50'
                  }`}
                >
                  {isNext && !isSel && <span className="next-ring" aria-hidden="true" />}
                  {hasNote && (
                    <span className="absolute bottom-1.5 left-1.5 h-1.5 w-1.5 rounded-full bg-sky-400" />
                  )}
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-num text-sm font-bold text-slate-100">{d}</span>
                    {s.done ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    ) : s.partial ? (
                      <CircleDashed className="h-4 w-4 text-amber-400" />
                    ) : s.workout.isRestDay ? (
                      <BedDouble className="h-3.5 w-3.5 text-slate-500" />
                    ) : null}
                  </div>
                  <span
                    className={`block truncate text-[11px] font-semibold ${
                      s.workout.isRestDay ? 'text-slate-500' : 'text-slate-300'
                    } ${shortDayLabel(s.workout).english ? 'font-en' : ''}`}
                  >
                    {shortDayLabel(s.workout).text}
                  </span>
                </motion.button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-emerald-500 bg-emerald-950/40" />
              مكتمل
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-amber-500 bg-amber-950/30" />
              جزئي
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm border border-slate-700 bg-[#080D18]" />
              راحة
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              عليه ملاحظة
            </span>
          </div>
        </div>

        {/* Selected day */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/86 p-4 sm:p-6 xl:col-span-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={selected.key}
              initial={{ opacity: 0, x: -14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="flex flex-col gap-2 border-b border-slate-800/90 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-slate-400">
                    <span className="font-semibold text-sky-400">{getTrainingMonthName(month)}</span> · اليوم{' '}
                    <span className="font-num font-bold text-slate-200">{day}</span> ·{' '}
                    {selected.workout.titleAr}
                  </p>
                  <h2 className="mt-1 flex items-baseline gap-2 text-xl font-bold text-slate-50">
                    {selected.workout.splitLabelAr}
                    <span className="font-en text-base font-semibold text-sky-400">
                      ({selected.workout.titleEn})
                    </span>
                  </h2>
                </div>
                <span
                  className={`inline-flex h-8 items-center gap-1.5 self-start rounded-lg px-3 text-xs font-semibold ${
                    selected.done
                      ? 'bg-emerald-600/20 text-emerald-300'
                      : selected.partial
                        ? 'bg-amber-500/15 text-amber-300'
                        : 'border border-slate-700 text-slate-400'
                  }`}
                >
                  {selected.done
                    ? 'تم إنجاز اليوم'
                    : selected.partial
                      ? `منجز ${selected.exDone} من ${selected.exTotal}`
                      : 'لم يُنجز بعد'}
                </span>
              </div>

              <div className="mt-4">
                <p className="mb-2 text-xs font-semibold text-sky-400">ملاحظة على هذا اليوم</p>
                <NoteEditor
                  value={notes.dateNotes[selected.key] ?? ''}
                  onSave={(t) => notes.saveNote('dateNotes', selected.key, t)}
                  placeholder={`ملاحظة لأحمد على اليوم ${day} من ${getTrainingMonthName(month)}…`}
                />
              </div>

              {selected.workout.isRestDay ? (
                <p className="mt-6 text-sm leading-relaxed text-slate-400">{selected.workout.restDescriptionAr}</p>
              ) : (
                <ul className="mt-6 divide-y divide-slate-800/70 rounded-xl border border-slate-800">
                  {selected.workout.exercises.map((ex) => {
                    const isDone = exDoneIds.includes(ex.id) || selected.done;
                    const log = trainee?.exerciseWeights[ex.id];
                    return (
                      <li key={ex.id} className="flex items-center gap-3 px-4 py-3">
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-slate-600" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-semibold ${isDone ? 'text-slate-100' : 'text-slate-300'}`}>
                            <span className="font-num ml-1.5 text-sky-400">{ex.order}.</span>
                            {ex.nameAr}
                          </p>
                          <p className="text-xs text-slate-400">
                            {resolveMachine(ex).stationTypeAr} · تسخين{' '}
                            <span className="font-num">{ex.warmupSets}</span> · المجاميع{' '}
                            <span className="font-num">{ex.workingSets}</span>
                          </p>
                        </div>
                        {log?.weight && (
                          <span className="font-num shrink-0 text-xs font-semibold text-emerald-400">
                            {log.weight} kg
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

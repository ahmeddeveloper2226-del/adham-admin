import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CalendarClock,
  Clock3,
  Dumbbell,
  Flame,
  Hourglass,
  Weight,
} from 'lucide-react';
import { WorkoutDay } from '../data/workoutPlan';
import { workoutForDay } from '../lib/plan';
import {
  TRAINING_DAYS_PER_MONTH,
  TraineeRecord,
  currentStreak,
  findExercise,
  findNextTrainingTarget,
  getTrainingMonthName,
  lastMonthWithActivity,
  monthCompleted,
  timeAgo,
  totalCompleted,
  totalExercisesDone,
} from '../lib/progress';

function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 700);
      const eased = 1 - Math.pow(1 - t, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown}</>;
}

interface OverviewViewProps {
  trainee: TraineeRecord;
  days: WorkoutDay[];
  onOpenDay: (month: number, day: number) => void;
}

export function OverviewView({ trainee, days, onOpenDay }: OverviewViewProps) {
  const next = findNextTrainingTarget(trainee.completedDays);
  const nextWorkout = workoutForDay(days, next.day);
  const currentMonthDone = monthCompleted(trainee, next.month);
  const daysLeft = TRAINING_DAYS_PER_MONTH - currentMonthDone;
  const months = Math.max(lastMonthWithActivity(trainee), next.month);

  const tiles = [
    {
      icon: CalendarCheck2,
      label: 'إجمالي الأيام المنجزة',
      value: totalCompleted(trainee),
      tone: 'text-emerald-400',
    },
    {
      icon: Hourglass,
      label: `الأيام المتبقية في ${getTrainingMonthName(next.month)}`,
      value: daysLeft,
      tone: 'text-sky-400',
    },
    {
      icon: Flame,
      label: 'أيام متتالية بدون انقطاع',
      value: currentStreak(trainee),
      tone: 'text-amber-400',
    },
    {
      icon: Dumbbell,
      label: 'تمارين تم تسجيلها',
      value: totalExercisesDone(trainee),
      tone: 'text-slate-100',
    },
  ];

  const weights = Object.entries(trainee.exerciseWeights)
    .map(([id, log]) => ({ id, log, info: findExercise(days, id) }))
    .filter((w) => w.info && w.log.weight)
    .sort((a, b) => (b.log.ts ?? 0) - (a.log.ts ?? 0));

  return (
    <section className="space-y-6">
      {/* KPI tiles */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ icon: Icon, label, value, tone }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: i * 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="card-glow rounded-xl border border-slate-800/90 bg-[#0B1221]/92 p-4"
          >
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Icon className={`h-4 w-4 ${tone}`} />
              <span className="truncate">{label}</span>
            </div>
            <p className={`font-num mt-2 text-3xl font-bold ${tone}`}>
              <CountUp value={value} />
            </p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
        {/* Month-by-month progress */}
        <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/86 p-4 sm:p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between border-b border-slate-800/80 pb-3">
            <h2 className="text-sm font-bold text-slate-100">التقدم في كل شهر تدريبي</h2>
            <span className="flex items-center gap-1.5 text-xs text-slate-400">
              <Clock3 className="h-3.5 w-3.5" />
              آخر نشاط: {timeAgo(trainee.updatedAt)}
            </span>
          </div>
          <ul className="space-y-4">
            {Array.from({ length: months }, (_, i) => i + 1).map((m, i) => {
              const done = monthCompleted(trainee, m);
              const pct = (done / TRAINING_DAYS_PER_MONTH) * 100;
              return (
                <li key={m}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{getTrainingMonthName(m)}</span>
                    <span className="text-slate-400">
                      <span className="font-num font-bold text-emerald-400">{done}</span>
                      <span className="font-num">/{TRAINING_DAYS_PER_MONTH}</span> يوم ·{' '}
                      متبقي <span className="font-num text-slate-200">{TRAINING_DAYS_PER_MONTH - done}</span>
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800/80">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-sky-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.9, delay: 0.1 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Next session */}
        <div className="space-y-6 xl:col-span-5">
          <motion.button
            type="button"
            whileHover={{ y: -2 }}
            onClick={() => onOpenDay(next.month, next.day)}
            className="card-glow block w-full rounded-xl border border-sky-500/40 bg-[#0B1221]/92 p-5 text-right"
          >
            <p className="flex items-center gap-2 text-xs font-semibold text-sky-400">
              <CalendarClock className="h-4 w-4" />
              التمرين القادم
            </p>
            <p className="mt-2 text-xl font-bold text-slate-50">
              {getTrainingMonthName(next.month)} · اليوم <span className="font-num">{next.day}</span>
            </p>
            <p className="mt-1 text-sm text-slate-300">
              {nextWorkout.splitLabelAr}{' '}
              <span className="font-en font-semibold text-sky-400">({nextWorkout.titleEn})</span>
            </p>
            <p className="mt-3 text-xs text-slate-400">اضغط لفتح اليوم وإضافة ملاحظة عليه</p>
          </motion.button>

          {/* Weight log */}
          <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/86 p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between border-b border-slate-800/80 pb-3">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-100">
                <Weight className="h-4 w-4 text-sky-400" />
                آخر الأوزان المسجلة
              </h2>
              <span className="font-num text-xs text-slate-400">{weights.length}</span>
            </div>
            {weights.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">لم يسجل أحمد أي وزن بعد.</p>
            ) : (
              <ul className="max-h-80 divide-y divide-slate-800/70 overflow-y-auto">
                {weights.map(({ id, log, info }) => (
                  <li key={id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">{info!.exercise.nameAr}</p>
                      <p className="text-xs text-slate-400">
                        {info!.day.titleAr} · <span className="font-en">{info!.day.titleEn}</span> · {log.updatedAt}
                      </p>
                    </div>
                    <div className="shrink-0 text-left">
                      <p className="font-num text-sm font-bold text-emerald-400">{log.weight} kg</p>
                      {log.reps && <p className="font-num text-xs text-slate-400">× {log.reps}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

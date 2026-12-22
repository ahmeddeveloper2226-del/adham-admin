import { WorkoutDay } from '../data/workoutPlan';
import { workoutForDay } from './plan';

// Mirrors the main site's progress model (trainees/{uid} in Firestore).
export interface WeightLog {
  weight: string;
  reps: string;
  updatedAt: string;
  ts?: number;
}

export interface TraineeRecord {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
  isAnonymous: boolean;
  updatedAt: Date | null;
  completedDays: Record<string, boolean>;
  completedExercises: Record<string, string[]>;
  exerciseWeights: Record<string, WeightLog>;
}

export const TRAINING_DAYS_PER_MONTH = 30;

export function formatTrainingDayKey(month: number, day: number): string {
  return `m${month}-d${day}`;
}

export function getTrainingMonthName(monthNumber: number): string {
  const ordinals: Record<number, string> = {
    1: 'الشهر الأول',
    2: 'الشهر الثاني',
    3: 'الشهر الثالث',
    4: 'الشهر الرابع',
    5: 'الشهر الخامس',
    6: 'الشهر السادس',
    7: 'الشهر السابع',
    8: 'الشهر الثامن',
    9: 'الشهر التاسع',
    10: 'الشهر العاشر',
    11: 'الشهر الحادي عشر',
    12: 'الشهر الثاني عشر',
  };
  return ordinals[monthNumber] ?? `الشهر ${monthNumber}`;
}

export function findNextTrainingTarget(completedDays: Record<string, boolean>) {
  for (let m = 1; m <= 24; m++) {
    for (let d = 1; d <= TRAINING_DAYS_PER_MONTH; d++) {
      if (!completedDays[formatTrainingDayKey(m, d)]) return { month: m, day: d };
    }
  }
  return { month: 1, day: 1 };
}

export function monthCompleted(t: TraineeRecord, month: number): number {
  let n = 0;
  for (let d = 1; d <= TRAINING_DAYS_PER_MONTH; d++) {
    if (t.completedDays[formatTrainingDayKey(month, d)]) n++;
  }
  return n;
}

export function totalCompleted(t: TraineeRecord): number {
  return Object.values(t.completedDays).filter(Boolean).length;
}

export function totalExercisesDone(t: TraineeRecord): number {
  return Object.values(t.completedExercises).reduce((s, l) => s + l.length, 0);
}

/** Consecutive finished days ending right before the next target. */
export function currentStreak(t: TraineeRecord): number {
  const next = findNextTrainingTarget(t.completedDays);
  let month = next.month;
  let day = next.day - 1;
  let streak = 0;
  while (month >= 1) {
    if (day < 1) {
      month -= 1;
      day = TRAINING_DAYS_PER_MONTH;
      continue;
    }
    if (!t.completedDays[formatTrainingDayKey(month, day)]) break;
    streak++;
    day--;
  }
  return streak;
}

/** Status of one calendar day for colouring the tracking grid. */
export function dayStatus(
  days: WorkoutDay[],
  t: TraineeRecord | null,
  month: number,
  day: number,
) {
  const key = formatTrainingDayKey(month, day);
  const workout = workoutForDay(days, day);
  const done = Boolean(t?.completedDays[key]);
  // Only exercises still in the plan count towards "x of y"
  const doneIds = t?.completedExercises[key] ?? [];
  const exDone = workout.exercises.filter((e) => doneIds.includes(e.id)).length;
  const exTotal = workout.exercises.length;
  return {
    key,
    workout,
    done,
    exDone,
    exTotal,
    partial: !done && exDone > 0,
  };
}

export function lastMonthWithActivity(t: TraineeRecord): number {
  let max = 1;
  for (const [k, v] of Object.entries(t.completedDays)) {
    const m = /^m(\d+)-d\d+$/.exec(k);
    if (v && m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

export function findExercise(days: WorkoutDay[], id: string) {
  for (const day of days) {
    const ex = day.exercises.find((e) => e.id === id);
    if (ex) return { exercise: ex, day };
  }
  return null;
}

export function traineeLabel(t: TraineeRecord): string {
  if (t.displayName) return t.displayName;
  if (t.email) return t.email;
  return `جهاز بدون تسجيل · ${t.uid.slice(0, 5)}`;
}

export function timeAgo(date: Date | null): string {
  if (!date) return '—';
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60) return 'الآن';
  if (diff < 3600) return `منذ ${Math.floor(diff / 60)} دقيقة`;
  if (diff < 86400) return `منذ ${Math.floor(diff / 3600)} ساعة`;
  const days = Math.floor(diff / 86400);
  if (days === 1) return 'أمس';
  if (days < 30) return `منذ ${days} يوم`;
  return date.toLocaleDateString('ar-EG');
}

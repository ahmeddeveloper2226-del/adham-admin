import { useState } from 'react';
import { motion } from 'motion/react';
import { BedDouble, MessageSquareText } from 'lucide-react';
import { WorkoutDay } from '../data/workoutPlan';
import { resolveMachine } from '../lib/plan';
import { ProgramNotesApi } from '../hooks/useAdmin';
import { NoteEditor } from './NoteEditor';

/** The weekly table, with a note box on every day and every exercise. */
export function ProgramNotesView({ notes, days: allDays }: { notes: ProgramNotesApi; days: WorkoutDay[] }) {
  const [picked, setFilter] = useState<number | 'all'>('all');
  const filter = allDays.some((d) => d.dayNumber === picked) ? picked : 'all';
  const days = filter === 'all' ? allDays : allDays.filter((d) => d.dayNumber === filter);

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800/90 bg-[#0B1221]/92 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-50 sm:text-2xl">ملاحظات على الجدول والتمارين</h1>
          <p className="mt-0.5 text-sm text-slate-400">
            الملاحظة على يوم من الأسبوع تظهر لأحمد في كل مرة يتكرر فيها اليوم، وملاحظة التمرين تظهر مع صورة الجهاز
          </p>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-slate-800 bg-[#070B14] p-1">
          {(['all', ...allDays.map((d) => d.dayNumber)] as Array<number | 'all'>).map((id) => {
            const active = filter === id;
            const day = allDays.find((d) => d.dayNumber === id);
            return (
              <button
                key={String(id)}
                type="button"
                onClick={() => setFilter(id)}
                className={`relative rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="admin-day-pill"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute inset-0 rounded-md bg-sky-600"
                  />
                )}
                <span className={`relative ${day ? 'font-en' : ''}`}>{day ? day.titleEn || day.titleAr : 'كل الأسبوع'}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className={`grid gap-5 ${filter === 'all' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
        {days.map((day, i) => (
          <motion.article
            key={day.dayNumber}
            layout
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="card-glow overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B1221]/92"
          >
            <div className="flex items-center justify-between gap-4 border-b border-slate-800/90 bg-[#0E172A] px-5 py-3.5">
              <div className="flex items-baseline gap-2.5">
                <h2 className="text-lg font-bold text-slate-50">{day.titleAr}:</h2>
                <span className="font-en text-lg font-bold text-sky-400">{day.titleEn}</span>
              </div>
              <span className="text-xs font-medium text-slate-400">{day.splitLabelAr}</span>
            </div>

            <div className="border-b border-slate-800/80 px-5 py-4">
              <p className="mb-2 text-xs font-semibold text-sky-400">ملاحظة على {day.titleAr} كله</p>
              <NoteEditor
                value={notes.dayNotes[String(day.dayNumber)] ?? ''}
                onSave={(t) => notes.saveNote('dayNotes', String(day.dayNumber), t)}
                placeholder={`مثال: ركّز على التمدد الكامل في تمارين ${day.titleEn}…`}
              />
            </div>

            {day.isRestDay ? (
              <div className="flex items-center gap-3 px-5 py-5 text-sm text-slate-400">
                <BedDouble className="h-5 w-5 shrink-0 text-sky-400" />
                {day.restDescriptionAr}
              </div>
            ) : (
              <ul className="divide-y divide-slate-800/70">
                {day.exercises.map((ex) => (
                  <li key={ex.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-100">
                          <span className="font-num text-xs text-sky-400">{ex.order}.</span>
                          {ex.nameAr}
                          {notes.exerciseNotes[ex.id] && (
                            <MessageSquareText className="h-3.5 w-3.5 text-sky-400" />
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {resolveMachine(ex).stationTypeAr} ·{' '}
                          <span className="font-num">{ex.workingSets}</span> {ex.intensityNoteAr}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <NoteEditor
                        compact
                        value={notes.exerciseNotes[ex.id] ?? ''}
                        onSave={(t) => notes.saveNote('exerciseNotes', ex.id, t)}
                        placeholder="ملاحظة على هذا التمرين…"
                        label="إضافة ملاحظة على التمرين"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.article>
        ))}
      </div>
    </section>
  );
}

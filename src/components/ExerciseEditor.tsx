import { ReactNode, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ImageOff, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { Exercise, MachineAsset, WorkoutDay } from '../data/workoutPlan';
import { IMAGE_FOCUS, VIDEO_LIBRARY, posterSrc, videoSrc } from '../data/gymMedia';
import { BUILTIN_IMAGES } from '../lib/plan';
import { useMachineImage } from '../hooks/useMachineImage';
import { uploadMachineImage } from '../hooks/usePlanEditor';

const INPUT =
  'w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none';

type MachinePatch = NonNullable<Exercise['custom']>;

interface ExerciseEditorProps {
  exercise: Exercise | null;
  day: WorkoutDay | null;
  days: WorkoutDay[];
  machine: (MachineAsset & { videos: string[] }) | null;
  onChange: (patch: Partial<Exercise>, key: string) => void;
  onChangeMachine: (patch: MachinePatch, key?: string) => void;
  onMoveToDay: (dayNumber: number) => void;
  onClose: () => void;
}

function Label({ text, children }: { text: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-slate-400">{text}</span>
      {children}
    </label>
  );
}

function MachinePhoto({ image }: { image: string }) {
  const src = useMachineImage(image);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  return (
    <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-[#0A101D] text-slate-500">
      {src === null ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : src && !broken ? (
        <img
          src={src}
          alt="صورة الجهاز"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          style={{ objectPosition: IMAGE_FOCUS[src] }}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="flex flex-col items-center gap-2 text-xs">
          <ImageOff className="h-6 w-6" />
          بدون صورة
        </span>
      )}
    </div>
  );
}

/** Everything Ahmed sees when he opens an exercise: photo, muscles, cues. */
export function ExerciseEditor({
  exercise,
  day,
  days,
  machine,
  onChange,
  onChangeMachine,
  onMoveToDay,
  onClose,
}: ExerciseEditorProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadFailed, setUploadFailed] = useState(false);
  const openId = exercise?.id;

  useEffect(() => {
    setUploadFailed(false);
    if (!openId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !uploading && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openId, onClose, uploading]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setUploadFailed(false);
    try {
      const image = await uploadMachineImage(file);
      latestChange.current({ image });
    } catch {
      setUploadFailed(true);
    } finally {
      setUploading(false);
    }
  };
  // The upload finishes later, so it must use the handler from that moment
  const latestChange = useRef(onChangeMachine);
  latestChange.current = onChangeMachine;

  const texts: Array<{ key: Exclude<keyof MachinePatch, 'videos'>; label: string; rows: number; ltr?: boolean }> = [
    { key: 'nameAr', label: 'اسم الجهاز (يظهر على الصورة)', rows: 1 },
    { key: 'nameEn', label: 'اسم الجهاز بالإنجليزي', rows: 1, ltr: true },
    { key: 'stationTypeAr', label: 'نوع الجهاز (يظهر تحت اسم التمرين)', rows: 1 },
    { key: 'targetMusclesAr', label: 'العضلات المستهدفة', rows: 1 },
    { key: 'setupCueAr', label: 'ضبط الجهاز', rows: 3 },
    { key: 'executionCueAr', label: 'طريقة الأداء الصحيحة', rows: 3 },
  ];

  return (
    <AnimatePresence>
      {exercise && day && machine && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="exercise-editor-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !uploading && onClose()}
            className="fixed inset-0 bg-[#04070D]/80"
          />
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0B1221] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800/90 px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-sky-400">{day.titleAr}</p>
                <h2
                  id="exercise-editor-title"
                  className="mt-1 truncate text-lg font-bold text-slate-50"
                >
                  {exercise.nameAr || 'تمرين بدون اسم'}
                </h2>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#0F182B] text-slate-300 hover:text-white disabled:opacity-40"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 overflow-y-auto px-5 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <MachinePhoto image={machine.image} />
                <div className="space-y-3">
                  <p className="text-xs text-slate-400">اختر صورة جاهزة أو ارفع صورة من جهازك</p>
                  <div className="grid max-h-44 grid-cols-3 gap-2 overflow-y-auto">
                    {Object.entries(BUILTIN_IMAGES).map(([key, src]) => {
                      const active = machine.image === `builtin:${key}` || machine.image === src;
                      return (
                        <button
                          key={key}
                          type="button"
                          aria-label={`صورة جاهزة ${key}`}
                          aria-pressed={active}
                          onClick={() => onChangeMachine({ image: `builtin:${key}` })}
                          className={`aspect-[4/3] overflow-hidden rounded-lg border transition-colors ${
                            active ? 'border-sky-400' : 'border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          <img
                            src={src}
                            alt=""
                            loading="lazy"
                            style={{ objectPosition: IMAGE_FOCUS[src] }}
                            className="h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void upload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white hover:bg-sky-500 disabled:opacity-60"
                    >
                      {uploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5" />
                      )}
                      {uploading ? 'جاري الرفع…' : 'رفع صورة'}
                    </button>
                    <button
                      type="button"
                      disabled={uploading || !machine.image}
                      onClick={() => onChangeMachine({ image: '' })}
                      className="h-9 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-rose-300 disabled:opacity-40"
                    >
                      إزالة الصورة
                    </button>
                  </div>
                  {uploadFailed && (
                    <p role="alert" className="text-xs text-rose-400">
                      تعذّر رفع الصورة — جرّب صورة JPG أو PNG وتأكد من الاتصال
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-800/80 pt-4">
                <p className="text-xs text-slate-400">فيديوهات الأداء</p>
                {machine.videos.length > 0 && (
                  <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {machine.videos.map((name) => (
                      <li key={name} className="space-y-2">
                        <video
                          src={videoSrc(name)}
                          poster={posterSrc(name)}
                          controls
                          muted
                          playsInline
                          preload="none"
                          className="aspect-[9/16] w-full rounded-lg border border-slate-800 bg-[#0A101D] object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onChangeMachine({ videos: machine.videos.filter((v) => v !== name) })
                          }
                          className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-700 text-xs font-semibold text-slate-300 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          إزالة الفيديو
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <select
                  aria-label="إضافة فيديو"
                  value=""
                  onChange={(e) =>
                    onChangeMachine({ videos: [...machine.videos, e.target.value] })
                  }
                  className={INPUT}
                >
                  <option value="" disabled>
                    إضافة فيديو من الموجودين…
                  </option>
                  {VIDEO_LIBRARY.filter((v) => !machine.videos.includes(v)).map((v) => (
                    <option key={v} value={v}>
                      {v.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-slate-800/80 pt-4 sm:grid-cols-2">
                <Label text="اسم التمرين بالإنجليزي">
                  <input
                    dir="ltr"
                    value={exercise.nameEn}
                    onChange={(e) => onChange({ nameEn: e.target.value }, `nameEn:${exercise.id}`)}
                    className={INPUT}
                  />
                </Label>
                <Label text="اليوم">
                  <select
                    value={day.dayNumber}
                    onChange={(e) => onMoveToDay(Number(e.target.value))}
                    className={INPUT}
                  >
                    {days
                      .filter((d) => !d.isRestDay || d.dayNumber === day.dayNumber)
                      .map((d) => (
                        <option key={d.dayNumber} value={d.dayNumber}>
                          {d.titleAr} {d.titleEn && `— ${d.titleEn}`}
                        </option>
                      ))}
                  </select>
                </Label>
                {texts.map(({ key, label, rows, ltr }) => (
                  <div key={key} className={rows > 1 ? 'sm:col-span-2' : ''}>
                    <Label text={label}>
                      {rows > 1 ? (
                        <textarea
                          rows={rows}
                          value={machine[key]}
                          onChange={(e) =>
                            onChangeMachine({ [key]: e.target.value }, `${key}:${exercise.id}`)
                          }
                          className={`${INPUT} resize-y`}
                        />
                      ) : (
                        <input
                          dir={ltr ? 'ltr' : undefined}
                          value={machine[key]}
                          onChange={(e) =>
                            onChangeMachine({ [key]: e.target.value }, `${key}:${exercise.id}`)
                          }
                          className={INPUT}
                        />
                      )}
                    </Label>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">أي خانة تسيبها فاضية مش هتظهر لأحمد.</p>
            </div>

            <div className="border-t border-slate-800/90 px-5 py-3">
              <button
                type="button"
                disabled={uploading}
                onClick={onClose}
                className="h-10 w-full rounded-lg bg-sky-600 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-60"
              >
                تم
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

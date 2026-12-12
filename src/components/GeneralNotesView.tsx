import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Loader2, NotebookPen, Pencil, Pin, PinOff, Plus, Trash2, X } from 'lucide-react';
import { GeneralNote, ProgramNotesApi } from '../hooks/useAdmin';

function NoteForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel,
}: {
  initial?: GeneralNote;
  onSubmit: (title: string, body: string, pinned: boolean) => Promise<void>;
  onCancel?: () => void;
  submitLabel: string;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!body.trim() && !title.trim()) return;
        setBusy(true);
        setFailed(false);
        try {
          await onSubmit(title, body, pinned);
          if (!initial) {
            setTitle('');
            setBody('');
            setPinned(false);
          }
        } catch {
          setFailed(true);
        } finally {
          setBusy(false);
        }
      }}
      className="space-y-3"
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="العنوان (مثال: النظام الغذائي هذا الأسبوع)"
        className="h-10 w-full rounded-lg border border-slate-700 bg-[#070B14] px-3 text-sm font-semibold text-slate-100 placeholder:font-normal placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        rows={5}
        placeholder="اكتب الملاحظة لأحمد…"
        className="w-full resize-y rounded-lg border border-slate-700 bg-[#070B14] px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-300">
          <input
            type="checkbox"
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
            className="h-4 w-4 accent-sky-500"
          />
          تثبيت في الأعلى
        </label>
        <div className="flex items-center gap-2">
          {failed && <span className="text-xs text-rose-400">تعذّر الحفظ</span>}
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="h-9 rounded-lg border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:text-white"
            >
              إلغاء
            </button>
          )}
          <motion.button
            type="submit"
            whileTap={{ scale: 0.96 }}
            disabled={busy}
            className="flex h-9 items-center gap-2 rounded-lg bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            {submitLabel}
          </motion.button>
        </div>
      </div>
    </form>
  );
}

export function GeneralNotesView({ notes }: { notes: ProgramNotesApi }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  return (
    <section className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-start">
      <div className="rounded-xl border border-slate-800/90 bg-[#0B1221]/92 p-4 sm:p-5 xl:sticky xl:top-24 xl:col-span-5">
        <h2 className="mb-1 flex items-center gap-2 text-base font-bold text-slate-50">
          <NotebookPen className="h-4 w-4 text-sky-400" />
          ملاحظة جديدة لأحمد
        </h2>
        <p className="mb-4 text-xs text-slate-400">تظهر فوراً في تبويب «ملاحظات الكوتش» على موقع أحمد.</p>
        <NoteForm submitLabel="نشر الملاحظة" onSubmit={notes.addGeneral} />
      </div>

      <div className="space-y-4 xl:col-span-7">
        {notes.general.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-800 px-6 py-14 text-center text-sm text-slate-400">
            لا توجد ملاحظات منشورة بعد.
          </div>
        )}
        <AnimatePresence initial={false}>
          {notes.general.map((note) => (
            <motion.article
              key={note.id}
              layout
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className={`card-glow overflow-hidden rounded-xl border bg-[#0B1221]/92 ${
                note.pinned ? 'border-sky-500/40' : 'border-slate-800/90'
              }`}
            >
              {editing === note.id ? (
                <div className="p-4">
                  <NoteForm
                    initial={note}
                    submitLabel="حفظ التعديل"
                    onCancel={() => setEditing(null)}
                    onSubmit={async (title, body, pinned) => {
                      await notes.updateGeneral(note.id, { title: title.trim(), body: body.trim(), pinned });
                      setEditing(null);
                    }}
                  />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-800/90 bg-[#0E172A] px-4 py-2.5">
                    <h3 className="flex min-w-0 items-center gap-2 text-sm font-bold text-slate-50">
                      {note.pinned && <Pin className="h-3.5 w-3.5 shrink-0 text-sky-400" />}
                      <span className="truncate">{note.title || 'ملاحظة'}</span>
                    </h3>
                    <div className="flex shrink-0 items-center gap-1">
                      <span className="ml-2 text-xs text-slate-500">
                        {note.createdAt?.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' })}
                      </span>
                      <button
                        type="button"
                        title={note.pinned ? 'إلغاء التثبيت' : 'تثبيت'}
                        onClick={() => void notes.updateGeneral(note.id, { pinned: !note.pinned })}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#132038] hover:text-sky-300"
                      >
                        {note.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        title="تعديل"
                        onClick={() => setEditing(note.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#132038] hover:text-sky-300"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {confirmDelete === note.id ? (
                        <span className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void notes.removeGeneral(note.id)}
                            className="h-8 rounded-lg bg-rose-600/90 px-2.5 text-xs font-semibold text-white hover:bg-rose-500"
                          >
                            حذف نهائي
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(null)}
                            aria-label="إلغاء"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          title="حذف"
                          onClick={() => setConfirmDelete(note.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#132038] hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="whitespace-pre-line px-4 py-3.5 text-sm leading-relaxed text-slate-300">{note.body}</p>
                </>
              )}
            </motion.article>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

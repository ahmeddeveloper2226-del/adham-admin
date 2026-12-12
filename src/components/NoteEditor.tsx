import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Loader2, MessageSquarePlus, MessageSquareText, Save, Trash2 } from 'lucide-react';

interface NoteEditorProps {
  value: string;
  onSave: (text: string) => Promise<void>;
  placeholder?: string;
  /** compact: collapsed into a small "add note" button until opened */
  compact?: boolean;
  label?: string;
}

/** Inline note box for a day or an exercise. Ctrl/⌘ + Enter saves. */
export function NoteEditor({ value, onSave, placeholder, compact, label }: NoteEditorProps) {
  const [draft, setDraft] = useState(value);
  const [open, setOpen] = useState(!compact || Boolean(value));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setDraft(value);
    if (value) setOpen(true);
  }, [value]);

  const dirty = draft.trim() !== value.trim();

  const save = async (text = draft) => {
    setSaving(true);
    setFailed(false);
    try {
      await onSave(text);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1600);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 transition-colors hover:text-sky-300"
      >
        <MessageSquarePlus className="h-3.5 w-3.5" />
        {label ?? 'إضافة ملاحظة'}
      </button>
    );
  }

  return (
    <motion.div
      initial={compact ? { opacity: 0, height: 0 } : false}
      animate={{ opacity: 1, height: 'auto' }}
      className="space-y-2"
    >
      <div className="relative">
        <MessageSquareText className="pointer-events-none absolute top-2.5 right-3 h-4 w-4 text-sky-400" />
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && dirty) {
              e.preventDefault();
              void save();
            }
          }}
          rows={Math.min(6, Math.max(2, draft.split('\n').length + 1))}
          placeholder={placeholder ?? 'اكتب ملاحظة لأحمد…'}
          className="w-full resize-y rounded-lg border border-slate-700 bg-[#070B14] py-2 pr-9 pl-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-600 focus:border-sky-400 focus:outline-none"
        />
      </div>
      <div className="flex items-center justify-end gap-2">
        <AnimatePresence>
          {failed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="ml-auto text-xs text-rose-400"
            >
              تعذّر الحفظ — تأكد من الصلاحيات
            </motion.span>
          )}
        </AnimatePresence>
        {value && (
          <button
            type="button"
            onClick={() => {
              setDraft('');
              void save('');
            }}
            className="flex h-8 items-center gap-1.5 rounded-lg border border-slate-800 px-2.5 text-xs text-slate-400 transition-colors hover:border-rose-500/50 hover:text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            حذف
          </button>
        )}
        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          disabled={!dirty || saving}
          onClick={() => void save()}
          className="flex h-8 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:bg-slate-800 disabled:text-slate-500"
        >
          {saving ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : saved ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          {saved ? 'تم الحفظ' : 'حفظ'}
        </motion.button>
      </div>
    </motion.div>
  );
}

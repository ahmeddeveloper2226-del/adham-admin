import { motion } from 'motion/react';
import { Copy, Loader2, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { User } from 'firebase/auth';

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

interface LoginScreenProps {
  mode: 'loading' | 'signed-out' | 'denied';
  user?: User;
  error: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export function LoginScreen({ mode, user, error, onSignIn, onSignOut }: LoginScreenProps) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="relative z-10 flex min-h-screen items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0B1221]/95 shadow-2xl"
      >
        <div className="border-b border-slate-800/90 bg-[#0E172A] px-6 py-5">
          <p className="text-xs font-semibold text-sky-400">لوحة التحكم · <span className="font-en">Admin</span></p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-50">متابعة برنامج أحمد</h1>
          <p className="font-en mt-1 text-sm font-bold tracking-wide text-slate-300">
            Coach: <span className="text-sky-400">Adham</span>
          </p>
        </div>

        <div className="px-6 py-6">
          {mode === 'loading' ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
              جاري التحقق…
            </div>
          ) : mode === 'signed-out' ? (
            <>
              <p className="text-sm leading-relaxed text-slate-300">
                سجّل الدخول بحساب Google الخاص بالكوتش لمتابعة الأيام المنجزة والمتبقية وإضافة الملاحظات.
              </p>
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                onClick={onSignIn}
                className="mt-5 flex h-11 w-full items-center justify-center gap-2.5 rounded-lg bg-slate-50 text-sm font-bold text-[#0B1221] transition-colors hover:bg-white"
              >
                <GoogleMark />
                الدخول بحساب Google
              </motion.button>
              {error && <p className="mt-3 text-xs leading-relaxed text-rose-400">{error}</p>}
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="text-sm font-bold text-slate-100">هذا الحساب غير مصرّح له</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-400">
                    لإضافة الكوتش كمسؤول: من Firebase Console → Firestore أنشئ مجموعة{' '}
                    <code className="font-en rounded bg-[#070B14] px-1 text-sky-300">admins</code> ومستند
                    اسمه (Document ID) هو هذا الإيميل بالضبط:
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(user?.email ?? '');
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                }}
                className="font-en mt-3 flex h-10 w-full items-center justify-between rounded-lg border border-slate-700 bg-[#070B14] px-3 text-sm text-slate-100 transition-colors hover:border-sky-500/50"
              >
                <span className="truncate">{user?.email}</span>
                {copied ? <ShieldCheck className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4 text-slate-400" />}
              </button>
              <p className="mt-2 text-xs text-slate-500">ثم أعد تحميل الصفحة.</p>
              <button
                type="button"
                onClick={onSignOut}
                className="mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-700 text-sm font-semibold text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                الدخول بحساب آخر
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

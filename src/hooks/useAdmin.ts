import { useCallback, useEffect, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import { TraineeRecord } from '../lib/progress';

export type AdminState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'denied'; user: User }
  | { status: 'admin'; user: User };

/** Google sign-in + admins/{email} allow-list check (enforced again by the rules). */
// Dev-only preview of the dashboard with sample data: http://localhost:3001/?demo
export const DEMO = import.meta.env.DEV && new URLSearchParams(location.search).has('demo');

function demoTrainee(): TraineeRecord {
  const completedDays: Record<string, boolean> = {};
  for (let d = 1; d <= 12; d++) completedDays[`m1-d${d}`] = d !== 9;
  return {
    uid: 'demo-uid',
    displayName: 'Ahmed (demo)',
    email: null,
    photoURL: null,
    isAnonymous: false,
    updatedAt: new Date(Date.now() - 2 * 3600 * 1000),
    completedDays,
    completedExercises: { 'm1-d9': ['d2_e1', 'd2_e2'] },
    exerciseWeights: {
      d1_e1: { weight: '60', reps: '10', updatedAt: '١٠/١٢/٢٠٢٦', ts: 2 },
      d5_e1: { weight: '140', reps: '12', updatedAt: '١١/١٢/٢٠٢٦', ts: 3 },
    },
  };
}

export function useAdminAuth() {
  const [state, setState] = useState<AdminState>(
    DEMO ? ({ status: 'admin', user: { email: 'demo@example.com' } } as AdminState) : { status: 'loading' },
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (DEMO) return;
    return onAuthStateChanged(auth, async (user) => {
      if (!user || user.isAnonymous) {
        setState({ status: 'signed-out' });
        return;
      }
      setState({ status: 'loading' });
      try {
        const snap = await getDoc(doc(db, 'admins', user.email ?? '_'));
        setState(snap.exists() ? { status: 'admin', user } : { status: 'denied', user });
      } catch {
        setState({ status: 'denied', user });
      }
    });
  }, []);

  const signIn = useCallback(async () => {
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      if (code === 'auth/unauthorized-domain') {
        setError('هذا الرابط غير مُضاف في Firebase → Authentication → Settings → Authorized domains');
      } else if (code === 'auth/popup-blocked') {
        setError('المتصفح منع نافذة تسجيل الدخول — اسمح بالنوافذ المنبثقة');
      } else {
        setError('تعذّر تسجيل الدخول، حاول مرة أخرى');
      }
    }
  }, []);

  return { state, error, signIn, signOut: () => signOut(auth) };
}

export function useTrainees(enabled: boolean) {
  const [trainees, setTrainees] = useState<TraineeRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    if (DEMO) {
      setTrainees([demoTrainee()]);
      setLoaded(true);
      return;
    }
    return onSnapshot(
      collection(db, 'trainees'),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            displayName: (data.displayName as string) ?? null,
            email: (data.email as string) ?? null,
            photoURL: (data.photoURL as string) ?? null,
            isAnonymous: Boolean(data.isAnonymous),
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
            completedDays: data.completedDays ?? {},
            completedExercises: data.completedExercises ?? {},
            exerciseWeights: data.exerciseWeights ?? {},
          } satisfies TraineeRecord;
        });
        // Google-linked accounts first, then most recently active
        list.sort(
          (a, b) =>
            Number(a.isAnonymous) - Number(b.isAnonymous) ||
            (b.updatedAt?.getTime() ?? 0) - (a.updatedAt?.getTime() ?? 0),
        );
        setTrainees(list);
        setLoaded(true);
      },
      () => setLoaded(true),
    );
  }, [enabled]);

  return { trainees, loaded };
}

export interface GeneralNote {
  id: string;
  title: string;
  body: string;
  pinned: boolean;
  createdAt: Date | null;
}

export type NoteField = 'dateNotes' | 'dayNotes' | 'exerciseNotes';

export function useProgramNotes(enabled: boolean) {
  const [maps, setMaps] = useState<Record<NoteField, Record<string, string>>>({
    dateNotes: {},
    dayNotes: {},
    exerciseNotes: {},
  });
  const [general, setGeneral] = useState<GeneralNote[]>([]);

  useEffect(() => {
    if (!enabled) return;
    const u1 = onSnapshot(doc(db, 'program', 'main'), (snap) => {
      const d = snap.data() ?? {};
      setMaps({
        dateNotes: d.dateNotes ?? {},
        dayNotes: d.dayNotes ?? {},
        exerciseNotes: d.exerciseNotes ?? {},
      });
    });
    const u2 = onSnapshot(
      query(collection(db, 'program', 'main', 'notes'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title ?? ''),
            body: String(data.body ?? ''),
            pinned: Boolean(data.pinned),
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null,
          };
        });
        list.sort((a, b) => Number(b.pinned) - Number(a.pinned));
        setGeneral(list);
      },
    );
    return () => {
      u1();
      u2();
    };
  }, [enabled]);

  const saveNote = useCallback(async (field: NoteField, key: string, text: string) => {
    const value = text.trim() ? text.trim() : deleteField();
    await setDoc(
      doc(db, 'program', 'main'),
      { [field]: { [key]: value }, updatedAt: serverTimestamp() },
      { merge: true },
    );
  }, []);

  const addGeneral = useCallback(async (title: string, body: string, pinned: boolean) => {
    await addDoc(collection(db, 'program', 'main', 'notes'), {
      title: title.trim(),
      body: body.trim(),
      pinned,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }, []);

  const updateGeneral = useCallback(
    async (id: string, patch: Partial<Pick<GeneralNote, 'title' | 'body' | 'pinned'>>) => {
      await updateDoc(doc(db, 'program', 'main', 'notes', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    },
    [],
  );

  const removeGeneral = useCallback(async (id: string) => {
    await deleteDoc(doc(db, 'program', 'main', 'notes', id));
  }, []);

  return { ...maps, general, saveNote, addGeneral, updateGeneral, removeGeneral };
}

export type ProgramNotesApi = ReturnType<typeof useProgramNotes>;

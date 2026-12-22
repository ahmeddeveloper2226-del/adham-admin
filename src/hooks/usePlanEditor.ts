import { useCallback, useEffect, useRef, useState } from 'react';
import { doc, onSnapshot, runTransaction, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEFAULT_PLAN, Plan, normalizePlan } from '../lib/plan';
import { DEMO } from './useAdmin';

export class PlanConflictError extends Error {}

const planRef = doc(db, 'program', 'plan');
const previousRef = doc(db, 'program', 'plan_prev');

/** Firestore rejects undefined, and the plan is plain data, so JSON drops them. */
const plain = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * The published plan plus a local draft. Nothing reaches Ahmed until publish(),
 * and every publish keeps the version it replaced in program/plan_prev.
 */
export function usePlanEditor(enabled: boolean) {
  const [published, setPublished] = useState<Plan>(DEFAULT_PLAN);
  const [previous, setPrevious] = useState<Plan | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [draft, setDraft] = useState<Plan | null>(null);
  const [history, setHistory] = useState<Array<Plan | null>>([]);
  const lastEdit = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    if (DEMO) {
      setStatus('ready');
      return;
    }
    const u1 = onSnapshot(
      planRef,
      (snap) => {
        setPublished(normalizePlan(snap.data()));
        setStatus('ready');
      },
      () => setStatus('error'),
    );
    const u2 = onSnapshot(
      previousRef,
      (snap) => setPrevious(snap.exists() ? normalizePlan(snap.data()) : null),
      () => {},
    );
    return () => {
      u1();
      u2();
    };
  }, [enabled]);

  useEffect(() => {
    if (!draft) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft]);

  const current = draft ?? published;

  /** editKey groups consecutive keystrokes in one field into one undo step. */
  const edit = useCallback(
    (change: (plan: Plan) => Plan, editKey?: string) => {
      if (!editKey || editKey !== lastEdit.current) setHistory((h) => [...h.slice(-49), draft]);
      lastEdit.current = editKey ?? null;
      setDraft(change(current));
    },
    [current, draft],
  );

  const undo = useCallback(() => {
    if (!history.length) return;
    lastEdit.current = null;
    setDraft(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  }, [history]);

  const discard = useCallback(() => {
    lastEdit.current = null;
    setDraft(null);
    setHistory([]);
  }, []);

  /** Loads older content as a draft; publishing it is still a separate step. */
  const restore = useCallback(
    (plan: Plan) => edit((now) => ({ ...plan, version: now.version })),
    [edit],
  );

  const publish = useCallback(
    async (overwrite = false) => {
      if (!draft) return;
      const { days, texts } = plain(draft);
      if (DEMO) {
        setPrevious(published);
        setPublished({ days, texts, version: published.version + 1 });
      } else {
        await runTransaction(db, async (tx) => {
          const live = normalizePlan((await tx.get(planRef)).data());
          if (!overwrite && live.version !== draft.version) throw new PlanConflictError();
          tx.set(previousRef, { ...plain(live), updatedAt: serverTimestamp() });
          tx.set(planRef, { days, texts, version: live.version + 1, updatedAt: serverTimestamp() });
        });
      }
      discard();
    },
    [draft, published, discard],
  );

  return {
    plan: current,
    published,
    previous,
    status,
    dirty: draft !== null,
    /** The other admin published while this draft was open. */
    outdated: draft !== null && draft.version !== published.version,
    canUndo: history.length > 0,
    edit,
    undo,
    discard,
    restore,
    publish,
  };
}

export type PlanEditorApi = ReturnType<typeof usePlanEditor>;

const MAX_UPLOAD_CHARS = 600_000; // a Firestore document holds up to 1 MiB

/** Shrinks a photo in the browser and stores it; returns its "img:" reference. */
export async function uploadMachineImage(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  let width = Math.min(1200, bitmap.width);
  let quality = 0.82;
  let data = '';
  do {
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width);
    canvas.height = Math.max(1, Math.round((width * bitmap.height) / bitmap.width));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0A101D'; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    data = canvas.toDataURL('image/jpeg', quality);
    width *= 0.8;
    quality = Math.max(0.6, quality - 0.06);
  } while (data.length > MAX_UPLOAD_CHARS && width > 200);
  bitmap.close();
  if (data.length > MAX_UPLOAD_CHARS) throw new Error('image too large');

  if (DEMO) return data;
  const id = `img_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
  await setDoc(doc(db, 'program', id), { data, createdAt: serverTimestamp() });
  return `img:${id}`;
}

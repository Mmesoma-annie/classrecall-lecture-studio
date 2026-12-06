import { useSyncExternalStore } from "react";
import { sampleLectures, type Lecture } from "./data";
import type { RecordingDraft } from "./recording";

export type RecordingEdit = Pick<Lecture, "title" | "courseId" | "lecturer" | "description">;
export type Moment = { id: string; lectureId: string; time: number; note: string; createdAt: number };
type State = {
  savedLectures: string[];
  moments: Moment[];
  history: { lectureId: string; at: number }[];
  recordings: Lecture[];
  studyLog: Record<string, number>; // yyyy-mm-dd -> minutes
};

const KEY = "classrecall:v1";
const initial: State = {
  savedLectures: ["l1", "l4"],
  moments: [
    { id: "m1", lectureId: "l1", time: 90, note: "Definition of a node — exam!", createdAt: 1 },
    { id: "m2", lectureId: "l4", time: 240, note: "Linear independence example", createdAt: 2 },
  ],
  history: [
    { lectureId: "l3", at: 3 },
    { lectureId: "l6", at: 2 },
    { lectureId: "l4", at: 1 },
  ],
  recordings: [],
  studyLog: {},
};

let state: State = initial;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial, ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    /* ignore corrupt storage */
  }
}

function set(fn: (s: State) => State) {
  load();
  const next = fn(state);
  localStorage.setItem(KEY, JSON.stringify(next));
  state = next;
  listeners.forEach((l) => l());
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      load();
      listeners.add(cb);
      queueMicrotask(cb);
      return () => listeners.delete(cb);
    },
    () => sel(state),
    () => sel(initial),
  );
}

export function useAllLectures() {
  const recs = useStore((s) => s.recordings);
  return [...recs, ...sampleLectures];
}

export const actions = {
  toggleSaved: (id: string) =>
    set((s) => ({
      ...s,
      savedLectures: s.savedLectures.includes(id) ? s.savedLectures.filter((x) => x !== id) : [id, ...s.savedLectures],
    })),
  addMoment: (lectureId: string, time: number, note: string) =>
    set((s) => ({
      ...s,
      moments: [{ id: crypto.randomUUID(), lectureId, time, note, createdAt: Date.now() }, ...s.moments],
    })),
  removeMoment: (id: string) => set((s) => ({ ...s, moments: s.moments.filter((m) => m.id !== id) })),
  watched: (lectureId: string) =>
    set((s) => {
      const day = new Date().toISOString().slice(0, 10);
      return {
        ...s,
        history: [{ lectureId, at: Date.now() }, ...s.history.filter((h) => h.lectureId !== lectureId)].slice(0, 20),
        studyLog: { ...s.studyLog, [day]: (s.studyLog[day] ?? 0) + 5 },
      };
    }),
  updateRecording: (id: string, patch: RecordingEdit) =>
    set((s) => ({ ...s, recordings: s.recordings.map((r) => (r.id === id && r.local ? { ...r, ...patch, id: r.id, local: true } : r)) })),
  addRecording: (l: Lecture) => set((s) => ({ ...s, recordings: [l, ...s.recordings] })),
  removeRecording: (id: string) =>
    set((s) => ({
      ...s,
      recordings: s.recordings.filter((r) => r.id !== id),
      savedLectures: s.savedLectures.filter((x) => x !== id),
      moments: s.moments.filter((m) => m.lectureId !== id),
      history: s.history.filter((h) => h.lectureId !== id),
    })),
};

/** Deletes the video first, then metadata, so a failed delete leaves the recording intact. Only device-owned recordings. */
export async function deleteRecording(id: string) {
  const r = state.recordings.find((x) => x.id === id);
  if (!r?.local) throw new Error("Only your own recordings can be deleted");
  await deleteVideo(id);
  actions.removeRecording(id);
}

// IndexedDB storage for recorded video blobs
const DB = "classrecall";
function db(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("videos");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export async function saveVideo(id: string, blob: Blob) {
  const d = await db();
  try { await new Promise<void>((res, rej) => {
    const tx = d.transaction("videos", "readwrite");
    tx.objectStore("videos").put(blob, id);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
    tx.onabort = () => rej(tx.error);
  }); } finally { d.close(); }
}
export async function getVideo(id: string): Promise<Blob | undefined> {
  const d = await db();
  try { return await new Promise<Blob | undefined>((res, rej) => {
    const r = d.transaction("videos").objectStore("videos").get(id);
    r.onsuccess = () => res(r.result as Blob | undefined);
    r.onerror = () => rej(r.error);
  }); } finally { d.close(); }
}
export async function deleteVideo(id: string) {
  const d = await db();
  try { await new Promise<void>((resolve, reject) => {
    const tx = d.transaction("videos", "readwrite");
    tx.objectStore("videos").delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }); } finally { d.close(); }
}

const DRAFT_KEY = "__recording-review-draft__";
export async function saveRecordingDraft(draft: RecordingDraft) {
  const d = await db();
  try { await new Promise<void>((resolve, reject) => {
    const tx = d.transaction("videos", "readwrite");
    tx.objectStore("videos").put(draft, DRAFT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  }); } finally { d.close(); }
}
export async function getRecordingDraft(): Promise<RecordingDraft | undefined> {
  const d = await db();
  try { return await new Promise<RecordingDraft | undefined>((resolve, reject) => {
    const request = d.transaction("videos").objectStore("videos").get(DRAFT_KEY);
    request.onsuccess = () => resolve(request.result as RecordingDraft | undefined);
    request.onerror = () => reject(request.error);
  }); } finally { d.close(); }
}
export const deleteRecordingDraft = () => deleteVideo(DRAFT_KEY);

export async function recordingStorageBytes(): Promise<number> {
  const d = await db();
  try { return await new Promise<number>((resolve, reject) => {
    let bytes = 0;
    const request = d.transaction("videos").objectStore("videos").openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) { resolve(bytes); return; }
      if (cursor.value instanceof Blob) bytes += cursor.value.size;
      cursor.continue();
    };
    request.onerror = () => reject(request.error);
  }); } finally { d.close(); }
}

import { useSyncExternalStore } from "react";
import { toast } from "sonner";

export type AppNotification = { id: string; title: string; message: string; time: number; read: boolean; kind: "success" | "error" | "info" };
type NotificationState = { items: AppNotification[]; sound: boolean };
const KEY = "classrecall:notifications:v1";
const initial: NotificationState = { items: [], sound: true };
let state = initial;
let loaded = false;
const listeners = new Set<() => void>();
let audio: AudioContext | undefined;
let lastSound = 0;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return;
    const saved = raw as Partial<NotificationState>;
    const items = Array.isArray(saved.items) ? saved.items.filter((n) => n && typeof n.id === "string" && typeof n.title === "string" && typeof n.message === "string" && typeof n.time === "number" && typeof n.read === "boolean" && ["success", "error", "info"].includes(n.kind)).slice(0, 100) : [];
    state = { items, sound: typeof saved.sound === "boolean" ? saved.sound : true };
  } catch { /* Notification storage must never interfere with recordings. */ }
}
function update(next: NotificationState) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* Still usable for this visit if storage is full. */ }
  listeners.forEach((cb) => cb());
}
export function useNotifications() {
  return useSyncExternalStore((cb) => {
    load(); listeners.add(cb); queueMicrotask(cb);
    return () => { listeners.delete(cb); };
  }, () => state, () => initial);
}

// Called only by a trusted user interaction; no autoplay on page load.
export function unlockNotificationAudio() {
  if (typeof window === "undefined") return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume().catch(() => {});
  } catch { /* Browsers without Web Audio still receive visual notifications. */ }
}
function playSound(now: number) {
  if (!state.sound || !audio || audio.state !== "running" || now - lastSound < 5000) return;
  try {
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "sine"; tone.frequency.value = 660;
    gain.gain.setValueAtTime(0, audio.currentTime);
    gain.gain.linearRampToValueAtTime(0.035, audio.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
    tone.connect(gain); gain.connect(audio.destination);
    tone.onended = () => { tone.disconnect(); gain.disconnect(); };
    tone.start(); tone.stop(audio.currentTime + 0.2); lastSound = now;
  } catch { /* Audio is optional. */ }
}
export function notify(kind: AppNotification["kind"], title: string, message: string) {
  load();
  const now = Date.now();
  if (state.items.some((n) => n.kind === kind && n.title === title && n.message === message && now - n.time < 2000)) return;
  const id = crypto.randomUUID();
  update({ ...state, items: [{ id, kind, title, message, time: now, read: false }, ...state.items].slice(0, 100) });
  const options = { id, description: message, duration: 5000 };
  if (kind === "success") toast.success(title, options);
  else if (kind === "error") toast.error(title, options);
  else toast.info(title, options);
  playSound(now);
}
export const notificationActions = {
  markRead(id: string) { load(); update({ ...state, items: state.items.map((n) => n.id === id ? { ...n, read: true } : n) }); },
  markAllRead() { load(); update({ ...state, items: state.items.map((n) => ({ ...n, read: true })) }); },
  clear(id: string) { load(); update({ ...state, items: state.items.filter((n) => n.id !== id) }); },
  clearAll() { load(); update({ ...state, items: [] }); },
  setSound(sound: boolean) { load(); update({ ...state, sound }); },
};
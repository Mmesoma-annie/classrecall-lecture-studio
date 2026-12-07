import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
const start = vi.fn();
const createAudio = vi.fn();
beforeEach(() => {
  vi.resetModules(); vi.clearAllMocks(); localStorage.clear();
  vi.stubGlobal("AudioContext", class {
    state = "running"; currentTime = 0; destination = {};
    constructor() { createAudio(); }
    createOscillator() { return { type: "", frequency: { value: 0 }, connect: vi.fn(), disconnect: vi.fn(), start, stop: vi.fn() }; }
    createGain() { return { gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() }; }
  });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

async function setup() {
  const module = await import("@/lib/notifications");
  const hook = renderHook(module.useNotifications);
  await waitFor(() => expect(hook.result.current.items).toHaveLength(0));
  return { ...module, hook };
}
describe("Real device notifications", () => {
  it("starts with no fabricated announcements or messages", async () => {
    const { hook } = await setup();
    expect(hook.result.current.items).toEqual([]);
    expect(createAudio).not.toHaveBeenCalled();
  });
  it("adds unread events and suppresses the same event within two seconds", async () => {
    const { notify, hook } = await setup();
    act(() => { notify("success", "Recording saved", "Lecture A"); notify("success", "Recording saved", "Lecture A"); });
    expect(hook.result.current.items).toHaveLength(1);
    expect(hook.result.current.items[0]).toMatchObject({ title: "Recording saved", message: "Lecture A", read: false });
    const { toast } = await import("sonner");
    expect(toast.success).toHaveBeenCalledOnce();
  });
  it("marks one event read without marking another", async () => {
    const { notify, hook, notificationActions } = await setup();
    act(() => { notify("success", "Recording saved", "A"); notify("error", "Recording error", "Denied"); });
    const first = hook.result.current.items[0];
    if (!first) throw new Error("Missing notification");
    act(() => notificationActions.markRead(first.id));
    expect(hook.result.current.items.map((n) => n.read)).toEqual([true, false]);
  });
  it("marks all events read", async () => {
    const { notify, hook, notificationActions } = await setup();
    act(() => { notify("success", "Saved", "A"); notify("error", "Error", "B"); notificationActions.markAllRead(); });
    expect(hook.result.current.items).toHaveLength(2);
    expect(hook.result.current.items.map((n) => n.read)).toEqual([true, true]);
  });
  it("clears only the selected event, then supports clearing all", async () => {
    const { notify, hook, notificationActions } = await setup();
    act(() => { notify("success", "Saved", "A"); notify("success", "Updated", "B"); });
    const first = hook.result.current.items[0];
    if (!first) throw new Error("Missing notification");
    act(() => notificationActions.clear(first.id));
    expect(hook.result.current.items.map((n) => n.message)).toEqual(["A"]);
    act(() => notificationActions.clearAll());
    expect(hook.result.current.items).toEqual([]);
  });
  it("persists read state and the sound setting without overwriting lecture storage", async () => {
    const { notify, notificationActions } = await setup();
    localStorage.setItem("classrecall:v1", "existing recordings");
    act(() => { notify("success", "Saved", "A"); notificationActions.markAllRead(); notificationActions.setSound(false); });
    cleanup(); vi.resetModules();
    const next = await import("@/lib/notifications");
    const hook = renderHook(next.useNotifications);
    await waitFor(() => expect(hook.result.current.sound).toBe(false));
    expect(hook.result.current.items[0]?.read).toBe(true);
    expect(localStorage.getItem("classrecall:v1")).toBe("existing recordings");
  });
  it("does not play sound before interaction and throttles sound to once per five seconds", async () => {
    const { notify, unlockNotificationAudio } = await setup();
    act(() => notify("success", "Saved", "A"));
    expect(start).not.toHaveBeenCalled();
    unlockNotificationAudio();
    act(() => { notify("success", "Updated", "B"); notify("error", "Error", "C"); });
    expect(start).toHaveBeenCalledOnce();
  });
  it("respects disabled sound even after interaction", async () => {
    const { notify, unlockNotificationAudio, notificationActions } = await setup();
    unlockNotificationAudio();
    act(() => { notificationActions.setSound(false); notify("success", "Saved", "A"); });
    expect(start).not.toHaveBeenCalled();
  });
  it("a notification persistence failure cannot turn a successful recording event into an error", async () => {
    const { notify, hook } = await setup();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Storage full"); });
    act(() => notify("success", "Recording saved", "A"));
    expect(hook.result.current.items[0]?.kind).toBe("success");
  });
});
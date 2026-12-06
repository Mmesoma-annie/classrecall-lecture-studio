import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cameraConstraints, validateRecording } from "@/lib/recording";
import { useRecorder } from "@/hooks/use-recorder";
import { getRecordingDraft, saveRecordingDraft } from "@/lib/store";

vi.mock("@/lib/store", () => ({
  getRecordingDraft: vi.fn(async () => undefined),
  saveRecordingDraft: vi.fn(async () => {}),
  deleteRecordingDraft: vi.fn(async () => {}),
}));

function makeStream(facing: string) {
  const video = { stop: vi.fn(), readyState: "live", getSettings: () => ({ facingMode: facing, deviceId: facing, width: 1280, height: 720 }), addEventListener: vi.fn() };
  const audio = { stop: vi.fn(), readyState: "live", enabled: true, muted: false, addEventListener: vi.fn() };
  return { video, audio, stream: { getTracks: () => [video, audio], getVideoTracks: () => [video], getAudioTracks: () => [audio] } as unknown as MediaStream };
}
class FakeRecorder {
  static instances: FakeRecorder[] = [];
  static isTypeSupported() { return true; }
  state = "inactive";
  mimeType = "video/webm";
  ondataavailable?: (e: { data: Blob }) => void;
  onstop?: () => void;
  onerror?: () => void;
  constructor(public stream: MediaStream) { FakeRecorder.instances.push(this); }
  start() { this.state = "recording"; }
  pause() { this.state = "paused"; }
  resume() { this.state = "recording"; }
  stop() { this.state = "inactive"; this.ondataavailable?.({ data: new Blob(["captured video"]) }); this.onstop?.(); }
}
let front: ReturnType<typeof makeStream>;
let rear: ReturnType<typeof makeStream>;
let getUserMedia: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.clearAllMocks(); FakeRecorder.instances = [];
  front = makeStream("user"); rear = makeStream("environment");
  getUserMedia = vi.fn(async (constraints: MediaStreamConstraints) => {
    const video = typeof constraints.video === "object" ? constraints.video : undefined;
    const mode = typeof video?.facingMode === "object" && !Array.isArray(video.facingMode) ? video.facingMode : undefined;
    return mode?.exact === "environment" || mode?.ideal === "environment" ? rear.stream : front.stream;
  });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia, enumerateDevices: vi.fn(async () => [{ kind: "videoinput" }, { kind: "videoinput" }]) } });
  vi.stubGlobal("MediaRecorder", FakeRecorder);
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => "blob:review"), revokeObjectURL: vi.fn() });
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
async function ready() {
  const hook = renderHook(() => useRecorder());
  await waitFor(() => expect(hook.result.current.busy).toBe(false));
  await act(async () => { await hook.result.current.openCamera(); });
  return hook;
}

describe("Recording rules", () => {
  it("requests the front camera with facingMode user", () => {
    expect(cameraConstraints("user", "720p")).toEqual({ audio: true, video: { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  });
  it("requests the rear camera with facingMode environment", () => {
    expect(cameraConstraints("environment", "720p", true).video).toMatchObject({ facingMode: { exact: "environment" } });
  });
  it("requests 1080p as 1920 by 1080 without requiring unsupported resolutions", () => {
    expect(cameraConstraints("user", "1080p").video).toMatchObject({ width: { ideal: 1920 }, height: { ideal: 1080 } });
  });
  it("keeps existing lecture validation", () => {
    expect(validateRecording({ courseId: "", title: "ab", lecturer: "a" })).toHaveProperty("courseId");
    expect(validateRecording({ courseId: "csc201", title: "Lecture", lecturer: "Dr Ada" })).toEqual({});
  });
  it("stops old camera and microphone before switching and records the selected camera", async () => {
    const hook = await ready();
    await act(async () => { await hook.result.current.openCamera("environment", "1080p", true); });
    expect(front.video.stop).toHaveBeenCalledOnce(); expect(front.audio.stop).toHaveBeenCalledOnce();
    expect(hook.result.current.facing).toBe("environment");
    vi.useFakeTimers();
    act(() => hook.result.current.startCountdown());
    act(() => vi.advanceTimersByTime(3000));
    expect(FakeRecorder.instances[0]?.stream).toBe(rear.stream);
    await act(async () => { await hook.result.current.openCamera("user"); });
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    await act(async () => hook.result.current.stop());
  });
  it("waits exactly three seconds before recording starts", async () => {
    const hook = await ready(); vi.useFakeTimers();
    act(() => hook.result.current.startCountdown());
    expect(hook.result.current.countdown).toBe(3);
    act(() => vi.advanceTimersByTime(1000)); expect(hook.result.current.countdown).toBe(2);
    act(() => vi.advanceTimersByTime(1000)); expect(hook.result.current.countdown).toBe(1);
    expect(FakeRecorder.instances).toHaveLength(0);
    act(() => vi.advanceTimersByTime(1000)); expect(hook.result.current.phase).toBe("recording");
    await act(async () => hook.result.current.stop());
  });
  it("cancels the countdown without capturing video", async () => {
    const hook = await ready(); vi.useFakeTimers();
    act(() => hook.result.current.startCountdown());
    act(() => vi.advanceTimersByTime(1000));
    act(() => hook.result.current.cancelCountdown());
    act(() => vi.advanceTimersByTime(5000));
    expect(FakeRecorder.instances).toHaveLength(0); expect(hook.result.current.phase).toBe("preview");
  });
  it("excludes paused time and blocks switching even while paused", async () => {
    const hook = await ready(); vi.useFakeTimers();
    act(() => hook.result.current.startCountdown()); act(() => vi.advanceTimersByTime(3000));
    act(() => vi.advanceTimersByTime(2000)); act(() => hook.result.current.pause());
    act(() => vi.advanceTimersByTime(9000));
    expect(hook.result.current.secs).toBe(2);
    await act(async () => { await hook.result.current.openCamera("environment", "720p", true); });
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    act(() => hook.result.current.resume()); act(() => vi.advanceTimersByTime(1000));
    await act(async () => hook.result.current.stop());
    expect(hook.result.current.secs).toBe(3); expect(hook.result.current.blob?.size).toBeGreaterThan(0);
    expect(front.video.stop).toHaveBeenCalledOnce(); expect(front.audio.stop).toHaveBeenCalledOnce();
    expect(saveRecordingDraft).toHaveBeenCalledWith(expect.objectContaining({ duration: 3 }));
  });
  it("falls back to the available camera when a rear camera is absent", async () => {
    const hook = await ready();
    getUserMedia.mockRejectedValueOnce(new DOMException("missing", "OverconstrainedError"));
    await act(async () => { await hook.result.current.openCamera("environment", "720p", true); });
    expect(hook.result.current.phase).toBe("preview"); expect(hook.result.current.facing).toBe("user");
    expect(getUserMedia).toHaveBeenCalledTimes(3);
  });
  it("handles denied permissions without pretending to open a camera", async () => {
    const hook = renderHook(() => useRecorder());
    await waitFor(() => expect(hook.result.current.busy).toBe(false));
    getUserMedia.mockRejectedValueOnce(new DOMException("denied", "NotAllowedError"));
    await act(async () => { await hook.result.current.openCamera(); });
    expect(hook.result.current.phase).toBe("idle"); expect(hook.result.current.mic).toBe(false);
    expect(hook.result.current.problem).toBeDefined(); expect(FakeRecorder.instances).toHaveLength(0);
  });
  it("restores a review draft after returning to the recorder", async () => {
    const draft = { blob: new Blob(["video"]), duration: 17, form: { title: "Recovered lecture", lecturer: "Dr Ada", courseId: "csc201" } };
    vi.mocked(getRecordingDraft).mockResolvedValueOnce(draft);
    const hook = renderHook(() => useRecorder());
    await waitFor(() => expect(hook.result.current.phase).toBe("stopped"));
    expect(hook.result.current.blob).toBe(draft.blob); expect(hook.result.current.form.title).toBe("Recovered lecture");
    expect(hook.result.current.secs).toBe(17);
  });
  it("stops every track when leaving preview", async () => {
    const hook = await ready(); hook.unmount();
    expect(front.video.stop).toHaveBeenCalledOnce(); expect(front.audio.stop).toHaveBeenCalledOnce();
  });
});

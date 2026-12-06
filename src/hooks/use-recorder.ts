import { useEffect, useRef, useState } from "react";
import { cameraConstraints, recordingError, recordingErrorName, stopTracks, type CameraFacing, type RecordingForm, type VideoQuality } from "@/lib/recording";
import { deleteRecordingDraft, getRecordingDraft, saveRecordingDraft } from "@/lib/store";

export type RecordingPhase = "idle" | "preview" | "countdown" | "recording" | "paused" | "stopping" | "stopped";
const emptyForm: RecordingForm = { courseId: "", title: "", lecturer: "" };

export function useRecorder() {
  const [form, setForm] = useState(emptyForm);
  const [phase, setPhase] = useState<RecordingPhase>("idle");
  const [problem, setProblem] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [supported, setSupported] = useState(true);
  const [busy, setBusy] = useState(true);
  const [facing, setFacing] = useState<CameraFacing>("user");
  const [quality, setQuality] = useState<VideoQuality>("720p");
  const [cameraCount, setCameraCount] = useState<number>();
  const [resolution, setResolution] = useState("");
  const [mic, setMic] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [secs, setSecs] = useState(0);
  const [blob, setBlob] = useState<Blob>();
  const [blobUrl, setBlobUrl] = useState<string>();
  const [draftReady, setDraftReady] = useState(false);
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const mounted = useRef(false);
  const requestId = useRef(0);
  const elapsed = useRef(0);
  const segmentStart = useRef<number | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const phaseRef = useRef<RecordingPhase>("idle");
  const busyRef = useRef(true);
  const finish = useRef<() => void>(() => {});
  const locked = phase === "countdown" || phase === "recording" || phase === "paused" || phase === "stopping";

  const changePhase = (next: RecordingPhase) => { phaseRef.current = next; setPhase(next); };
  const captureDuration = () => (elapsed.current + (segmentStart.current === null ? 0 : performance.now() - segmentStart.current)) / 1000;
  const cancelCountdown = () => {
    if (countdownTimer.current) clearInterval(countdownTimer.current);
    countdownTimer.current = null;
    if (phaseRef.current === "countdown") changePhase("preview");
  };

  useEffect(() => {
    mounted.current = true;
    setSupported(Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined");
    void getRecordingDraft().then((draft) => {
      if (!mounted.current || !draft) return;
      setForm(draft.form); setBlob(draft.blob); setSecs(draft.duration);
      setDraftReady(true); phaseRef.current = "stopped"; setPhase("stopped");
      setNotice("Your unsaved recording has been restored.");
    }).catch(() => { if (mounted.current) setNotice("Draft recovery is unavailable. Save or download recordings before leaving."); })
      .finally(() => { if (mounted.current) { busyRef.current = false; setBusy(false); } });
    return () => {
      mounted.current = false;
      requestId.current += 1;
      if (countdownTimer.current) clearInterval(countdownTimer.current);
      const r = recorder.current;
      if (r && r.state !== "inactive") r.stop();
      stopTracks(stream.current);
      stream.current = null;
    };
  }, []);

  useEffect(() => {
    if (!blob) { setBlobUrl(undefined); return; }
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  useEffect(() => {
    if (!blob) return;
    let current = true;
    void saveRecordingDraft({ blob, duration: secs, form }).then(() => {
      if (current) setDraftReady(true);
    }).catch(() => {
      if (current) { setDraftReady(false); setProblem("This recording could not be backed up. Save it or download a copy before leaving; device storage may be full."); }
    });
    return () => { current = false; };
  }, [blob, form, secs]);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => setSecs(captureDuration()), 250);
    return () => clearInterval(timer);
  }, [phase]);

  const updateForm = (next: RecordingForm) => { setDraftReady(false); setForm(next); };
  const openCamera = async (nextFacing: CameraFacing = facing, nextQuality: VideoQuality = quality, switching = false) => {
    if (busyRef.current || ["countdown", "recording", "paused", "stopping", "stopped"].includes(phaseRef.current)) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setSupported(false); return; }
    busyRef.current = true; setBusy(true); setProblem(undefined); setNotice(undefined);
    const id = ++requestId.current;
    const oldSettings = stream.current?.getVideoTracks()[0]?.getSettings();
    stopTracks(stream.current); stream.current = null; setMic(false); changePhase("idle");
    if (live.current) live.current.srcObject = null;
    const get = async (f: CameraFacing, exact: boolean) => {
      try { return await navigator.mediaDevices.getUserMedia(cameraConstraints(f, nextQuality, exact)); }
      catch (error) {
        if (recordingErrorName(error) === "OverconstrainedError" && !exact) {
          return navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: { ideal: f } } });
        }
        throw error;
      }
    };
    try {
      let s: MediaStream;
      let requestedFacing = nextFacing;
      try { s = await get(nextFacing, switching); }
      catch (error) {
        if (!switching || !["OverconstrainedError", "NotFoundError"].includes(recordingErrorName(error))) throw error;
        requestedFacing = facing;
        s = await get(facing, false);
        if (mounted.current) setNotice("That camera is not available. The available camera is active.");
      }
      if (!mounted.current || id !== requestId.current) { stopTracks(s); return; }
      const videoTrack = s.getVideoTracks()[0];
      const settings = videoTrack?.getSettings();
      const actualFacing = settings?.facingMode;
      setFacing(actualFacing === "environment" || actualFacing === "user" ? actualFacing : requestedFacing);
      setQuality(nextQuality);
      setResolution(settings?.width && settings.height ? `${settings.width} × ${settings.height}` : "Device default");
      if (switching && settings?.deviceId && settings.deviceId === oldSettings?.deviceId) setNotice("Only the available camera could be opened on this device.");
      if (settings?.height && settings.height < (nextQuality === "1080p" ? 1080 : 720)) setNotice("The selected quality is unavailable. Using the best resolution this camera supports.");
      stream.current = s;
      const audio = s.getAudioTracks()[0];
      const updateMic = () => { if (mounted.current) setMic(Boolean(audio && audio.enabled && !audio.muted && audio.readyState === "live")); };
      updateMic();
      audio?.addEventListener("mute", updateMic);
      audio?.addEventListener("unmute", updateMic);
      const interrupted = () => {
        if (!mounted.current || stream.current !== s) return;
        setProblem("Camera or microphone disconnected. Any captured footage is available for review.");
        if (recorder.current && recorder.current.state !== "inactive") finish.current();
        else { cancelCountdown(); stopTracks(s); stream.current = null; setMic(false); changePhase("idle"); }
      };
      videoTrack?.addEventListener("ended", interrupted);
      audio?.addEventListener("ended", () => { updateMic(); interrupted(); });
      if (live.current) { live.current.srcObject = s; void live.current.play().catch(() => {}); }
      changePhase("preview");
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (mounted.current && id === requestId.current) setCameraCount(devices.filter((d) => d.kind === "videoinput").length);
      } catch { /* Switching can still use facingMode without enumeration. */ }
    } catch (error) {
      if (mounted.current && id === requestId.current) { setProblem(recordingError(error)); changePhase("idle"); }
    } finally {
      if (mounted.current && id === requestId.current) { busyRef.current = false; setBusy(false); }
    }
  };

  const beginCapture = () => {
    const s = stream.current;
    if (!s || !s.getVideoTracks().some((t) => t.readyState === "live")) { setProblem("The camera is no longer available. Enable it again."); changePhase("idle"); return; }
    try {
      const mime = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
      const r = mime ? new MediaRecorder(s, { mimeType: mime }) : new MediaRecorder(s);
      const chunks: Blob[] = [];
      r.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      r.onstop = () => {
        stopTracks(s);
        if (!mounted.current) return;
        stream.current = null; recorder.current = null; setMic(false);
        const b = new Blob(chunks, { type: r.mimeType || "video/webm" });
        if (!b.size) { setProblem("Nothing was captured. Please enable the camera and try again."); changePhase("idle"); return; }
        setDraftReady(false); setBlob(b); setSecs(captureDuration()); changePhase("stopped");
      };
      r.onerror = () => { setProblem("Recording was interrupted. Review and save any captured footage."); finish.current(); };
      elapsed.current = 0; segmentStart.current = performance.now();
      r.start(1000); recorder.current = r; setSecs(0); changePhase("recording");
    } catch {
      segmentStart.current = null;
      setProblem("Recording could not start in this browser. Try again or use the latest Chrome, Edge, Firefox or Safari."); changePhase("preview");
    }
  };
  const startCountdown = () => {
    if (phaseRef.current !== "preview" || busyRef.current) return;
    setProblem(undefined); setCountdown(3); changePhase("countdown");
    let remaining = 3;
    countdownTimer.current = setInterval(() => {
      remaining -= 1;
      if (!mounted.current) return;
      if (remaining === 0) {
        if (countdownTimer.current) clearInterval(countdownTimer.current);
        countdownTimer.current = null;
        beginCapture();
      } else setCountdown(remaining);
    }, 1000);
  };
  const pause = () => {
    const r = recorder.current;
    if (!r || r.state !== "recording") return;
    r.pause(); elapsed.current = captureDuration() * 1000; segmentStart.current = null;
    setSecs(elapsed.current / 1000); changePhase("paused");
  };
  const resume = () => {
    const r = recorder.current;
    if (!r || r.state !== "paused") return;
    r.resume(); segmentStart.current = performance.now(); changePhase("recording");
  };
  const stop = () => {
    const r = recorder.current;
    if (!r || r.state === "inactive") return;
    elapsed.current = captureDuration() * 1000; segmentStart.current = null;
    changePhase("stopping"); r.stop();
  };
  finish.current = stop;
  const discard = async () => {
    try { await deleteRecordingDraft(); }
    catch { setProblem("The draft could not be removed. Please try again."); return; }
    setBlob(undefined); setSecs(0); setDraftReady(false); setProblem(undefined); setNotice(undefined); changePhase("idle");
  };
  return { form, updateForm, phase, problem, setProblem, notice, supported, busy, facing, quality, setQuality,
    cameraCount, resolution, mic, countdown, secs, blob, blobUrl, draftReady, live, locked,
    openCamera, startCountdown, cancelCountdown, pause, resume, stop, discard };
}

import { createFileRoute, useBlocker, useNavigate } from "@tanstack/react-router";
import { Camera, Circle, Download, FlipHorizontal2, HardDrive, Mic, MicOff, Pause, Play, Save, Square, Trash2, AlertTriangle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRecorder } from "@/hooks/use-recorder";
import { courses, fmtTime } from "@/lib/data";
import { validateRecording, type RecordingForm, type VideoQuality } from "@/lib/recording";
import { actions, deleteRecordingDraft, deleteVideo, recordingStorageBytes, saveVideo, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { RecordingPermissionDialog } from "@/components/RecordingPermissionDialog";
import { notify } from "@/lib/notifications";

export const Route = createFileRoute("/_student/record")({
  head: () => ({
    meta: [
      { title: "Record Lecture — ClassRecall" },
      { name: "description", content: "Record a lecture with your camera and microphone." },
      { property: "og:title", content: "Record Lecture — ClassRecall" },
      { property: "og:description", content: "Record a classroom lecture in your browser." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Record,
});

function Record() {
  const navigate = useNavigate();
  const r = useRecorder();
  const [errors, setErrors] = useState<Partial<Record<keyof RecordingForm, string>>>({});
  const [saving, setSaving] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [storage, setStorage] = useState<number>();
  const [quota, setQuota] = useState<number>();
  const [permissionOpen, setPermissionOpen] = useState(true);
  const reportedProblem = useRef<string | undefined>(undefined);
  const count = useStore((s) => s.recordings.length);
  const saved = useRef(false);
  const protectedRecording = r.locked || Boolean(r.blob && !r.draftReady) || saving;
  useBlocker({
    shouldBlockFn: () => {
      if (saved.current || !protectedRecording) return false;
      toast.error(r.locked ? "Stop recording before leaving this page. Your footage will be kept for review." : "Save or download your recording before leaving, or wait for the review backup to finish.");
      return true;
    },
    enableBeforeUnload: () => !saved.current && protectedRecording,
  });

  useEffect(() => {
    void recordingStorageBytes().then(setStorage).catch(() => {});
    if (navigator.storage?.estimate) void navigator.storage.estimate().then((s) => setQuota(s.quota)).catch(() => {});
  }, [count]);

  useEffect(() => {
    if (r.problem && r.problem !== reportedProblem.current) notify("error", "Recording error", r.problem);
    reportedProblem.current = r.problem;
  }, [r.problem]);

  const validate = () => {
    const next = validateRecording(r.form);
    setErrors(next);
    if (Object.keys(next).length) { toast.error("Please complete the lecture details first"); return false; }
    return true;
  };
  const save = async () => {
    if (!r.blob || saving || !validate()) return;
    setSaving(true);
    const id = `rec-${crypto.randomUUID()}`;
    let metadataSaved = false;
    try {
      await saveVideo(id, r.blob);
      actions.addRecording({
        id, title: r.form.title.trim(), lecturer: r.form.lecturer.trim(), courseId: r.form.courseId,
        date: new Date().toISOString().slice(0, 10), duration: r.secs, videoUrl: "",
        description: "Recorded with ClassRecall on this device.", local: true,
      });
      metadataSaved = true;
      saved.current = true;
      try { await deleteRecordingDraft(); } catch { /* The saved lecture is already durable. */ }
      notify("success", "Recording saved", `“${r.form.title.trim()}” is ready to play on this device.`);
      await navigate({ to: "/lectures/$id", params: { id } });
    } catch {
      if (!metadataSaved) {
        void deleteVideo(id).catch(() => {});
        notify("error", "Recording save failed", "Your device storage may be full. Download a copy to keep the recording safe.");
      }
      setSaving(false);
    }
  };
  const field = "h-11 w-full rounded-xl border bg-card px-3 outline-hidden focus:ring-2 focus:ring-ring";
  const status = { idle: "Camera off", preview: "Ready to record", countdown: "Starting soon", recording: "Recording", paused: "Paused", stopping: "Preparing review…", stopped: "Review recording" }[r.phase];
  const review = r.phase === "stopped";

  return (
    <div className="space-y-6">
      <RecordingPermissionDialog open={permissionOpen && !r.busy && r.phase === "idle" && r.supported} onOpenChange={setPermissionOpen} onAllow={() => { void r.openCamera(); }} />
      <div>
        <h1 className="text-2xl font-bold text-navy">Record Lecture</h1>
        <p className="text-sm text-muted-foreground">Make sure you have your lecturer's permission before recording.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <form className="space-y-4 rounded-2xl bg-card p-5 shadow-card" onSubmit={(e) => e.preventDefault()} noValidate>
          <h2 className="font-semibold">{review ? "Recording details" : "Lecture details"}</h2>
          {([
            ["courseId", "Course"],
            ["title", review ? "Rename recording" : "Lecture title"],
            ["lecturer", "Lecturer"],
          ] as const).map(([k, label]) => (
            <div key={k}>
              <label htmlFor={k} className="mb-1 block text-sm font-medium">{label}</label>
              {k === "courseId" ? (
                <select id={k} disabled={r.locked || saving || discarding} value={r.form.courseId} onChange={(e) => r.updateForm({ ...r.form, courseId: e.target.value })} className={field}>
                  <option value="">Select a course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
                </select>
              ) : (
                <input id={k} disabled={r.locked || saving || discarding} value={r.form[k]} maxLength={100} onChange={(e) => r.updateForm({ ...r.form, [k]: e.target.value })} className={field}
                  placeholder={k === "title" ? "e.g. Introduction to Graphs" : "e.g. Dr. Adaeze Okafor"} />
              )}
              {errors[k] && <p className="mt-1 text-xs text-destructive">{errors[k]}</p>}
            </div>
          ))}
          {!review && <div>
            <label htmlFor="quality" className="mb-1 block text-sm font-medium">Video quality</label>
            <select id="quality" value={r.quality} disabled={r.locked || r.busy} className={field} onChange={(e) => {
              const quality = e.target.value as VideoQuality;
              if (r.phase === "preview") void r.openCamera(r.facing, quality);
              else r.setQuality(quality);
            }}>
              <option value="720p">720p</option><option value="1080p">1080p</option>
            </select>
            {r.resolution && <p className="mt-1 text-xs text-muted-foreground">Camera resolution: {r.resolution}</p>}
          </div>}
          <div className="flex items-start gap-2 border-t pt-4 text-xs text-muted-foreground">
            <HardDrive className="h-4 w-4 shrink-0" />
            <div><p>{count} saved {count === 1 ? "recording" : "recordings"}{storage !== undefined ? ` · ${(storage / 1e6).toFixed(1)} MB of video` : ""}</p>
            {quota !== undefined && <p className="mt-1">Browser storage allowance: approximately {(quota / 1e9).toFixed(1)} GB</p>}</div>
          </div>
        </form>

        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span role="status" className="flex items-center gap-2 font-semibold text-navy">
              <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", r.phase === "recording" ? "bg-record motion-safe:animate-pulse" : "bg-muted-foreground")} />{status}
            </span>
            {!review && <span className={cn("flex items-center gap-1.5 text-xs", r.mic ? "text-primary" : "text-muted-foreground")}>
              {r.mic ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}{r.mic ? "Microphone active" : "Microphone off"}
            </span>}
          </div>
          <div className="relative overflow-hidden rounded-2xl bg-navy">
            <video ref={r.live} muted autoPlay playsInline className={cn("aspect-video w-full object-contain", r.facing === "user" && "-scale-x-100", review && "hidden")} />
            {review && r.blobUrl && <video aria-label="Recording review" src={r.blobUrl} controls playsInline className="aspect-video w-full" />}
            {r.phase === "idle" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 text-center text-navy-foreground sm:p-6">
                <Camera className="h-8 w-8 text-cyan sm:h-10 sm:w-10" />
                {r.supported ? <>
                  <p className="text-sm">{r.busy ? "Preparing camera…" : "Camera preview"}</p>
                  <Button disabled={r.busy} onClick={() => setPermissionOpen(true)} className="bg-cyan text-navy hover:bg-cyan/90">{r.problem ? "Retry camera & microphone" : "Enable camera & microphone"}</Button>
                </> : <p className="text-sm">Recording isn't supported in this browser. Try the latest Chrome, Edge, Firefox or Safari.</p>}
              </div>
            )}
            {!review && r.phase !== "idle" && <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
              <span className="rounded-md bg-navy/80 px-2 py-1 text-xs text-navy-foreground">{r.facing === "user" ? "Front camera" : "Rear camera"}</span>
              <Button variant="secondary" size="icon" aria-label="Switch camera" title={r.locked ? "Stop recording before switching cameras" : r.cameraCount === 1 ? "Only one camera available" : "Switch front / rear camera"}
                disabled={r.locked || r.busy || r.cameraCount === 1} onClick={() => void r.openCamera(r.facing === "user" ? "environment" : "user", r.quality, true)}>
                <FlipHorizontal2 />
              </Button>
            </div>}
            {r.locked && r.phase !== "countdown" && <span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md bg-navy/80 px-3 py-1 font-mono text-sm text-navy-foreground">
              <span className={cn("h-2.5 w-2.5 rounded-full bg-record", r.phase === "recording" && "motion-safe:animate-pulse")} />
              {r.phase === "paused" ? "PAUSED" : "REC"} {fmtTime(r.secs)}
            </span>}
            {r.phase === "countdown" && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-navy/70 text-navy-foreground">
              <span role="timer" aria-live="assertive" className="text-6xl font-bold">{r.countdown}</span>
              <Button variant="secondary" onClick={r.cancelCountdown}><X /> Cancel countdown</Button>
            </div>}
          </div>
          {r.problem && <p role="alert" className="flex gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="h-4 w-4 shrink-0" />{r.problem}</p>}
          {r.notice && <p className="text-sm text-muted-foreground">{r.notice}</p>}
          {r.locked && <p className="text-xs text-muted-foreground">Stop recording before switching cameras or quality, including when paused.</p>}
          {r.cameraCount === 1 && !review && <p className="text-xs text-muted-foreground">Only one camera is available on this device.</p>}
          <div className="flex flex-wrap items-center gap-3">
            {r.phase === "preview" && <Button disabled={r.busy} onClick={() => { if (validate()) r.startCountdown(); }} size="lg" className="h-14 bg-record px-6 text-base text-primary-foreground hover:bg-record/90"><Circle className="fill-current" /> Start recording</Button>}
            {r.phase === "recording" && <Button size="lg" variant="outline" onClick={r.pause}><Pause /> Pause</Button>}
            {r.phase === "paused" && <Button size="lg" variant="outline" onClick={r.resume}><Play /> Resume</Button>}
            {(r.phase === "recording" || r.phase === "paused") && <Button size="lg" onClick={r.stop} className="bg-navy text-navy-foreground hover:bg-navy/90"><Square /> Stop recording</Button>}
            {review && <>
              <Button onClick={() => void save()} disabled={saving || discarding}><Save />{saving ? "Saving…" : "Save recording"}</Button>
              <Button variant="ghost" disabled={saving || discarding} onClick={() => {
                if (!window.confirm("Discard this recording? This cannot be undone.")) return;
                setDiscarding(true); void r.discard().finally(() => setDiscarding(false));
              }}><Trash2 /> Discard</Button>
              {r.blobUrl && <Button asChild variant="outline"><a href={r.blobUrl} download={`${r.form.title.trim() || "ClassRecall recording"}.${r.blob?.type.includes("mp4") ? "mp4" : "webm"}`}><Download /> Download</a></Button>}
            </>}
          </div>
          {review && <div className="space-y-1 text-sm text-muted-foreground">
            <p>Duration {fmtTime(r.secs)} · {((r.blob?.size ?? 0) / 1e6).toFixed(1)} MB</p>
            <p className="text-xs">{r.draftReady ? "Unsaved review is backed up on this device. Return here to finish saving." : "Backing up your recording for review…"}</p>
          </div>}
          <p className="text-xs text-muted-foreground">Recordings are stored only in this browser on this device.</p>
        </div>
      </div>
    </div>
  );
}

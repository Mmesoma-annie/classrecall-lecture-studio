import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Camera, Pause, Play, Save, Square, Trash2, Video, AlertTriangle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { courses, fmtTime } from "@/lib/data";
import { actions, saveVideo } from "@/lib/store";
import { cn } from "@/lib/utils";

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

type Phase = "idle" | "preview" | "recording" | "paused" | "stopped";

function Record() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ courseId: "", title: "", lecturer: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof form, string>>>({});
  const [phase, setPhase] = useState<Phase>("idle");
  const [problem, setProblem] = useState<string>();
  const [secs, setSecs] = useState(0);
  const [blob, setBlob] = useState<Blob>();
  const [blobUrl, setBlobUrl] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [supported, setSupported] = useState(true);
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  useEffect(() => {
    setSupported(!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined");
    return () => stream.current?.getTracks().forEach((t) => t.stop());
  }, []);

  useEffect(() => {
    if (phase !== "recording") return;
    const i = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(i);
  }, [phase]);

  const validate = () => {
    const e: typeof errors = {};
    if (!form.courseId) e.courseId = "Select a course";
    if (form.title.trim().length < 3) e.title = "Enter a lecture title (at least 3 characters)";
    if (form.lecturer.trim().length < 2) e.lecturer = "Enter the lecturer's name";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const openCamera = async () => {
    setProblem(undefined);
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      stream.current = s;
      if (live.current) { live.current.srcObject = s; void live.current.play(); }
      setPhase("preview");
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      setProblem(
        name === "NotAllowedError" ? "Camera or microphone permission was denied. Allow access in your browser's site settings and try again."
        : name === "NotFoundError" ? "No camera or microphone was found on this device."
        : "The camera could not be started. Another app may be using it.",
      );
    }
  };

  const start = () => {
    if (!stream.current) return;
    if (!validate()) { toast.error("Please complete the lecture details first"); return; }
    const type = ["video/webm;codecs=vp9,opus", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = type ? new MediaRecorder(stream.current, { mimeType: type }) : new MediaRecorder(stream.current);
    chunks.current = [];
    r.ondataavailable = (e) => { if (e.data.size) chunks.current.push(e.data); };
    r.onstop = () => {
      const b = new Blob(chunks.current, { type: r.mimeType || "video/webm" });
      if (!b.size) { setProblem("Nothing was captured. Please try recording again."); setPhase("preview"); return; }
      setBlob(b);
      setBlobUrl(URL.createObjectURL(b));
      setPhase("stopped");
    };
    r.start(1000);
    rec.current = r;
    setSecs(0);
    setPhase("recording");
  };

  const pause = () => { rec.current?.pause(); setPhase("paused"); };
  const resume = () => { rec.current?.resume(); setPhase("recording"); };
  const stop = () => rec.current?.stop();
  const discard = () => {
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    setBlob(undefined); setBlobUrl(undefined); setSecs(0);
    setPhase(stream.current ? "preview" : "idle");
  };

  const save = async () => {
    if (!blob || !validate()) return;
    setSaving(true);
    const id = `rec-${Date.now()}`;
    try {
      await saveVideo(id, blob);
      actions.addRecording({
        id, title: form.title.trim(), lecturer: form.lecturer.trim(), courseId: form.courseId,
        date: new Date().toISOString().slice(0, 10), duration: secs, videoUrl: "",
        description: "Recorded with ClassRecall on this device.", local: true,
      });
      stream.current?.getTracks().forEach((t) => t.stop());
      toast.success("Recording saved to this device");
      void navigate({ to: "/lectures/$id", params: { id } });
    } catch {
      toast.error("Could not save the recording. Your device storage may be full.");
      setSaving(false);
    }
  };

  const field = "h-11 w-full rounded-xl border bg-card px-3 outline-hidden focus:ring-2 focus:ring-ring";
  const locked = phase === "recording" || phase === "paused";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy">Record Lecture</h1>
        <p className="text-sm text-muted-foreground">Make sure you have your lecturer's permission before recording.</p>
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <form className="space-y-4 rounded-2xl bg-card p-5 shadow-card" onSubmit={(e) => e.preventDefault()} noValidate>
          <h2 className="font-semibold">Lecture details</h2>
          {([
            ["courseId", "Course"],
            ["title", "Lecture title"],
            ["lecturer", "Lecturer"],
          ] as const).map(([k, label]) => (
            <div key={k}>
              <label htmlFor={k} className="mb-1 block text-sm font-medium">{label}</label>
              {k === "courseId" ? (
                <select id={k} disabled={locked} value={form.courseId} onChange={(e) => setForm({ ...form, courseId: e.target.value })} className={field}>
                  <option value="">Select a course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
                </select>
              ) : (
                <input id={k} disabled={locked} value={form[k]} maxLength={100} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={field}
                  placeholder={k === "title" ? "e.g. Introduction to Graphs" : "e.g. Dr. Adaeze Okafor"} />
              )}
              {errors[k] && <p className="mt-1 text-xs text-destructive">{errors[k]}</p>}
            </div>
          ))}
        </form>

        <div className="space-y-4 lg:col-span-2">
          <div className="relative overflow-hidden rounded-2xl bg-navy">
            <video ref={live} muted playsInline className={cn("aspect-video w-full -scale-x-100", phase === "stopped" && "hidden")} />
            {phase === "stopped" && blobUrl && <video src={blobUrl} controls playsInline className="aspect-video w-full" />}
            {phase === "idle" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-navy-foreground">
                <Camera className="h-10 w-10 text-cyan" />
                {supported ? (
                  <>
                    <p>Turn on your camera to preview before recording.</p>
                    <Button onClick={openCamera} className="bg-cyan text-navy hover:bg-cyan/90">Enable camera & microphone</Button>
                  </>
                ) : (
                  <p>Recording isn't supported in this browser. Try the latest Chrome, Edge, Firefox or Safari.</p>
                )}
              </div>
            )}
            {locked && (
              <span className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-navy/80 px-3 py-1 font-mono text-sm text-navy-foreground">
                <span className={cn("h-2.5 w-2.5 rounded-full bg-record", phase === "recording" && "animate-pulse")} />
                {phase === "paused" ? "PAUSED" : "REC"} {fmtTime(secs)}
              </span>
            )}
          </div>
          {problem && (
            <p role="alert" className="flex gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
              <AlertTriangle className="h-4 w-4 shrink-0" /> {problem}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            {phase === "preview" && <Button onClick={start} className="bg-record hover:bg-record/90"><Video /> Start recording</Button>}
            {phase === "recording" && <Button variant="outline" onClick={pause}><Pause /> Pause</Button>}
            {phase === "paused" && <Button variant="outline" onClick={resume}><Play /> Resume</Button>}
            {locked && <Button onClick={stop} className="bg-navy hover:bg-navy/90"><Square /> Stop</Button>}
            {phase === "stopped" && (
              <>
                <Button onClick={save} disabled={saving}><Save /> {saving ? "Saving…" : "Save recording"}</Button>
                <Button variant="ghost" onClick={discard}><Trash2 /> Discard</Button>
                <span className="text-sm text-muted-foreground">Length {fmtTime(secs)} · {((blob?.size ?? 0) / 1e6).toFixed(1)} MB</span>
              </>
            )}
          </div>
          <p className="text-xs text-muted-foreground">Recordings are stored only in this browser on this device.</p>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Bookmark, BookmarkPlus, Info, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LectureCard } from "@/components/LectureCard";
import { RecordingActions } from "@/components/RecordingActions";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { courseOf, fmtDate, fmtTime } from "@/lib/data";
import { actions, getVideo, useAllLectures, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_student/lectures/$id")({
  head: () => ({
    meta: [
      { title: "Lecture — ClassRecall" },
      { name: "description", content: "Watch and revise a lecture." },
      { property: "og:title", content: "Lecture — ClassRecall" },
      { property: "og:description", content: "Replay your lecture and bookmark key moments. Transcription and summaries are future features." },
      { property: "og:type", content: "video.other" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LectureDetail,
});

function ComingSoon({ what }: { what: string }) {
  return (
    <p className="flex items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm text-secondary-foreground">
      <Info className="h-4 w-4 shrink-0" /> {what} is a future feature. This recording has not been transcribed or summarised.
    </p>
  );
}

function LectureDetail() {
  const { id } = Route.useParams();
  const all = useAllLectures();
  const lecture = all.find((l) => l.id === id);
  const saved = useStore((s) => s.savedLectures.includes(id));
  const allMoments = useStore((s) => s.moments);
  const moments = allMoments.filter((m) => m.lectureId === id).sort((a, b) => a.time - b.time);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [now, setNow] = useState(0);
  const [note, setNote] = useState("");
  const [missing, setMissing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!lecture) return;
    actions.watched(lecture.id);
    if (!lecture.local) { setSrc(lecture.videoUrl); return; }
    let url: string | undefined;
    getVideo(lecture.id).then((b) => {
      if (b) { url = URL.createObjectURL(b); setSrc(url); } else setMissing(true);
    }).catch(() => setMissing(true));
    return () => { if (url) URL.revokeObjectURL(url); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lecture?.id]);

  if (!lecture) {
    return (
      <div className="rounded-2xl bg-card p-10 text-center shadow-card">
        <p className="font-semibold">Lecture not found.</p>
        <Link to="/lectures" className="text-primary">Back to My Lectures</Link>
      </div>
    );
  }
  const c = courseOf(lecture.courseId);
  const seek = (t: number) => { if (video.current) { video.current.currentTime = t; void video.current.play(); } };
  const addMoment = () => {
    const t = video.current?.currentTime ?? 0;
    actions.addMoment(lecture.id, t, note.trim() || `Moment at ${fmtTime(t)}`);
    setNote("");
    toast.success(`Bookmarked ${fmtTime(t)}`);
  };
  const related = all.filter((l) => l.courseId === lecture.courseId && l.id !== lecture.id).slice(0, 3);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <div className="w-full min-w-0 overflow-hidden rounded-2xl bg-navy">
          {missing ? (
            <div className="flex aspect-video items-center justify-center p-6 text-center text-navy-foreground">This recording's video is no longer stored on this device.</div>
          ) : (
            <video ref={video} src={src} controls playsInline className="block aspect-video w-full max-w-full" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} />
          )}
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
          <div className="min-w-0 [overflow-wrap:anywhere]">
            <p className="text-sm font-semibold text-purple">{c?.code} · {c?.name}</p>
            <h1 className="text-2xl font-bold text-navy">{lecture.title}</h1>
            <p className="text-sm text-muted-foreground">{lecture.lecturer} · {fmtDate(lecture.date)} · {fmtTime(lecture.duration)}</p>
          </div>
          <Button className="shrink-0 self-start" variant={saved ? "default" : "outline"} onClick={() => actions.toggleSaved(lecture.id)} aria-pressed={saved}>
            <Bookmark className={cn(saved && "fill-current")} /> {saved ? "Saved" : "Save"}
          </Button>
        </div>
        <p className="[overflow-wrap:anywhere]">{lecture.description}</p>
        <RecordingActions lecture={lecture} onDeleted={() => void navigate({ to: "/lectures" })} />
        <Tabs defaultValue="bookmarks" className="min-w-0 rounded-2xl bg-card p-4 shadow-card">
          <div className="max-w-full overflow-x-auto" onFocus={(e) => {
            const container = e.currentTarget;
            const tab = e.target.getBoundingClientRect();
            const bounds = container.getBoundingClientRect();
            if (tab.left < bounds.left) container.scrollBy({ left: tab.left - bounds.left });
            else if (tab.right > bounds.right) container.scrollBy({ left: tab.right - bounds.right });
          }}>
          <TabsList className="w-max">
            <TabsTrigger value="bookmarks">Bookmarks ({moments.length})</TabsTrigger>
            <TabsTrigger value="transcript">Transcript (soon)</TabsTrigger>
            <TabsTrigger value="summary">Summary (soon)</TabsTrigger>
          </TabsList>
          </div>
          <TabsContent value="transcript" className="pt-3"><ComingSoon what="Speech-to-text transcription" /></TabsContent>
          <TabsContent value="summary" className="pt-3"><ComingSoon what="Lecture summarisation" /></TabsContent>
          <TabsContent value="bookmarks" className="pt-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} placeholder="Note for this moment (optional)" aria-label="Bookmark note" className="h-10 w-full min-w-0 flex-none rounded-lg border px-3 text-sm sm:flex-1" />
              <Button onClick={addMoment}><BookmarkPlus /> Bookmark {fmtTime(now)}</Button>
            </div>
            <ul className="mt-3 space-y-2">
              {moments.map((m) => (
                <li key={m.id} className="flex items-center gap-2 rounded-lg bg-background p-2 text-sm">
                  <button onClick={() => seek(m.time)} className="font-mono text-primary">{fmtTime(m.time)}</button>
                  <span className="min-w-0 flex-1 truncate">{m.note}</span>
                  <button onClick={() => actions.removeMoment(m.id)} aria-label="Remove bookmark" className="p-1 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
              {!moments.length && <li className="text-sm text-muted-foreground">No bookmarked moments yet.</li>}
            </ul>
          </TabsContent>
        </Tabs>
      </div>
      <aside className="min-w-0 space-y-4">
        <h2 className="font-semibold text-navy">Related lectures</h2>
        {related.length ? related.map((l) => <LectureCard key={l.id} lecture={l} />) : <p className="text-sm text-muted-foreground">No other lectures in this course yet.</p>}
      </aside>
    </div>
  );
}

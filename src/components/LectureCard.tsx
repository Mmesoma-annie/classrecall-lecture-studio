import { Link } from "@tanstack/react-router";
import { Bookmark, Play, Clock } from "lucide-react";
import { courseOf, fmtDate, fmtTime, type Lecture } from "@/lib/data";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { RecordingActions } from "./RecordingActions";

const tone: Record<string, string> = {
  primary: "bg-primary",
  purple: "bg-purple",
  cyan: "bg-cyan",
  record: "bg-record",
};

export function Thumb({ lecture, className }: { lecture: Lecture; className?: string }) {
  const c = courseOf(lecture.courseId);
  return (
    <div className={cn("relative flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-navy", className)}>
      <div className={cn("absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-60", tone[c?.color ?? "primary"])} />
      <div className="absolute -bottom-8 -left-4 h-20 w-20 rounded-full bg-purple opacity-40" />
      <span className="absolute left-3 top-3 rounded-md bg-card/15 px-2 py-0.5 text-xs font-semibold text-navy-foreground">
        {c?.code}
      </span>
      {lecture.local && (
        <span className="absolute right-3 top-3 rounded-md bg-record px-2 py-0.5 text-xs font-semibold text-destructive-foreground">
          My recording
        </span>
      )}
      <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-card/90 text-primary">
        <Play className="h-5 w-5 fill-current" />
      </span>
      <span className="absolute bottom-2 right-2 rounded bg-navy/80 px-1.5 text-xs text-navy-foreground">
        {fmtTime(lecture.duration)}
      </span>
    </div>
  );
}

export function LectureCard({ lecture }: { lecture: Lecture }) {
  const saved = useStore((s) => s.savedLectures.includes(lecture.id));
  const c = courseOf(lecture.courseId);
  return (
    <div className="group min-w-0 rounded-2xl bg-card p-3 shadow-card transition-shadow hover:shadow-lg">
      <Link to="/lectures/$id" params={{ id: lecture.id }} aria-label={`Play ${lecture.title}`}>
        <Thumb lecture={lecture} />
      </Link>
      <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 px-1 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <Link to="/lectures/$id" params={{ id: lecture.id }} className="block [overflow-wrap:anywhere] font-semibold hover:text-primary sm:truncate">
            {lecture.title}
          </Link>
          <p className="[overflow-wrap:anywhere] text-sm text-muted-foreground sm:truncate">{lecture.lecturer}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span className="min-w-0 [overflow-wrap:anywhere] font-medium text-purple">{c?.name}</span><span>· {fmtDate(lecture.date)}</span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap"><Clock className="h-3 w-3 shrink-0" /> {fmtTime(lecture.duration)}</span>
          </p>
        </div>
        <div className="flex shrink-0 justify-self-end self-start">
        <RecordingActions lecture={lecture} compact />
        <button
          onClick={() => actions.toggleSaved(lecture.id)}
          aria-label={saved ? "Remove bookmark" : "Bookmark lecture"}
          aria-pressed={saved}
          className="shrink-0 self-start rounded-lg p-2 text-muted-foreground hover:bg-muted"
        >
          <Bookmark className={cn("h-5 w-5", saved && "fill-purple text-purple")} />
        </button>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, Bookmark, Video, Clock } from "lucide-react";
import { LectureCard, Thumb } from "@/components/LectureCard";
import { Button } from "@/components/ui/button";
import { courses, fmtTime } from "@/lib/data";
import { useAllLectures, useStore } from "@/lib/store";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_student/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — ClassRecall" },
      { name: "description", content: "Your ClassRecall student dashboard." },
      { property: "og:title", content: "Dashboard — ClassRecall" },
      { property: "og:description", content: "Your recorded lectures, courses and study activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { profile } = useAuth();
  const all = useAllLectures();
  const history = useStore((s) => s.history);
  const moments = useStore((s) => s.moments);
  const log = useStore((s) => s.studyLog);
  const recent = history.map((h) => all.find((l) => l.id === h.lectureId)).filter((l) => l !== undefined).slice(0, 3);
  const added = [...all].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const totalSec = all.reduce((n, l) => n + l.duration, 0);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    return { label: d.toLocaleDateString("en-GB", { weekday: "short" }), min: log[key] ?? 0 };
  });
  const max = Math.max(30, ...days.map((d) => d.min));
  const featured = recent[0] ?? all[0];

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:flex sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">{profile ? `Welcome back, ${profile.display_name.split(" ")[0]} 👋` : "Welcome to ClassRecall 👋"}</h1>
          <p className="text-muted-foreground">Your lecture. Your time. Your learning.</p>
          <p className="mt-1 text-xs text-muted-foreground">Recordings are stored on this device only and are not synced to your account.</p>
        </div>
        <Button asChild className="bg-record hover:bg-record/90"><Link to="/record"><Video /> Record a lecture</Link></Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          [Video, "Recorded lectures", all.length],
          [BookOpen, "Courses", courses.length],
          [Bookmark, "Bookmarked moments", moments.length],
          [Clock, "Hours of content", (totalSec / 3600).toFixed(1)],
        ].map(([Icon, label, val]) => {
          const I = Icon as typeof Video;
          return (
            <div key={label as string} className="rounded-2xl bg-card p-4 shadow-card">
              <I className="h-5 w-5 text-purple" />
              <p className="mt-3 text-2xl font-bold text-navy">{val as string}</p>
              <p className="text-sm text-muted-foreground">{label as string}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {featured && (
          <div className="rounded-2xl bg-card p-4 shadow-card lg:col-span-2">
            <h2 className="mb-3 font-semibold text-navy">Continue watching</h2>
            <Link to="/lectures/$id" params={{ id: featured.id }}><Thumb lecture={featured} /></Link>
            <p className="mt-3 font-semibold">{featured.title}</p>
            <p className="text-sm text-muted-foreground">{featured.lecturer} · {fmtTime(featured.duration)}</p>
          </div>
        )}
        <div className="rounded-2xl bg-card p-4 shadow-card">
          <h2 className="font-semibold text-navy">Study activity</h2>
          <p className="text-xs text-muted-foreground">Minutes this week (from lectures you open)</p>
          <div className="mt-6 flex h-40 items-end gap-2">
            {days.map((d) => (
              <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="w-full rounded-t-md bg-brand" style={{ height: `${(d.min / max) * 100}%`, minHeight: 4 }} title={`${d.min} min`} />
                <span className="text-xs text-muted-foreground">{d.label}</span>
              </div>
            ))}
          </div>
          <h3 className="mt-6 text-sm font-semibold">Recently watched</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {recent.map((l) => (
              <li key={l.id}><Link to="/lectures/$id" params={{ id: l.id }} className="hover:text-primary">{l.title}</Link></li>
            ))}
          </ul>
        </div>
      </div>

      <section>
        <h2 className="mb-3 font-semibold text-navy">Courses</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {courses.map((c) => (
            <Link key={c.id} to="/lectures" search={{ course: c.id }} className="rounded-2xl bg-card p-4 shadow-card hover:ring-2 hover:ring-cyan">
              <p className="text-xs font-semibold text-purple">{c.code}</p>
              <p className="font-semibold">{c.name}</p>
              <p className="mt-2 text-sm text-muted-foreground">{all.filter((l) => l.courseId === c.id).length} lectures</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold text-navy">Recently added</h2>
          <Link to="/lectures" className="text-sm text-primary">View all</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {added.map((l) => <LectureCard key={l.id} lecture={l} />)}
        </div>
      </section>
    </div>
  );
}

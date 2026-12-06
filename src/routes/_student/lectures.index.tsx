import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { LectureCard } from "@/components/LectureCard";
import { courses } from "@/lib/data";
import { useAllLectures } from "@/lib/store";
import { cn } from "@/lib/utils";

type S = { q?: string | undefined; course?: string | undefined };

export const Route = createFileRoute("/_student/lectures/")({
  validateSearch: (s: Record<string, unknown>): S => ({
    ...(typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
    ...(typeof s["course"] === "string" && s["course"] ? { course: s["course"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "My Lectures — ClassRecall" },
      { name: "description", content: "Search and filter your recorded lectures." },
      { property: "og:title", content: "My Lectures — ClassRecall" },
      { property: "og:description", content: "Your lecture library." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Lectures,
});

function Lectures() {
  const { q = "", course } = Route.useSearch();
  const navigate = Route.useNavigate();
  const all = useAllLectures();
  const term = q.toLowerCase();
  const list = all.filter((l) => {
    const c = courses.find((x) => x.id === l.courseId);
    const hay = `${l.title} ${l.lecturer} ${c?.name ?? ""} ${c?.code ?? ""}`.toLowerCase();
    return (!course || l.courseId === course) && (!term || hay.includes(term));
  });
  const chip = (id: string | undefined, label: string) => (
    <button
      key={label}
      onClick={() => void navigate({ to: ".", search: (p) => ({ ...p, course: id }) })}
      className={cn("rounded-full px-4 py-1.5 text-sm font-medium", course === id ? "bg-purple text-primary-foreground" : "bg-card shadow-card hover:bg-secondary")}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">My Lectures</h1>
      <div className="relative max-w-lg">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => void navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value || undefined }), replace: true })}
          placeholder="Search by title, lecturer or course"
          aria-label="Search by title, lecturer or course"
          className="h-11 w-full rounded-xl border bg-card pl-9 pr-3 outline-hidden focus:ring-2 focus:ring-ring"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        {chip(undefined, "All courses")}
        {courses.map((c) => chip(c.id, c.name))}
      </div>
      <p className="text-sm text-muted-foreground">{list.length} lecture{list.length === 1 ? "" : "s"}</p>
      {list.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((l) => <LectureCard key={l.id} lecture={l} />)}</div>
      ) : (
        <div className="rounded-2xl bg-card p-10 text-center text-muted-foreground shadow-card">No lectures match your search.</div>
      )}
    </div>
  );
}

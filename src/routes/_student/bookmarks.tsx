import { createFileRoute, Link } from "@tanstack/react-router";
import { Trash2 } from "lucide-react";
import { LectureCard } from "@/components/LectureCard";
import { fmtTime } from "@/lib/data";
import { actions, useAllLectures, useStore } from "@/lib/store";

export const Route = createFileRoute("/_student/bookmarks")({
  head: () => ({
    meta: [
      { title: "Bookmarks — ClassRecall" },
      { name: "description", content: "Saved lectures and bookmarked moments." },
      { property: "og:title", content: "Bookmarks — ClassRecall" },
      { property: "og:description", content: "Revisit your saved lectures and key moments." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Bookmarks,
});

function Bookmarks() {
  const all = useAllLectures();
  const savedIds = useStore((s) => s.savedLectures);
  const moments = useStore((s) => s.moments);
  const saved = savedIds.map((id) => all.find((l) => l.id === id)).filter((l) => l !== undefined);
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-navy">Bookmarks</h1>
      <section>
        <h2 className="mb-3 font-semibold">Important moments</h2>
        <div className="rounded-2xl bg-card shadow-card">
          {moments.length ? (
            <ul className="divide-y">
              {moments.map((m) => {
                const l = all.find((x) => x.id === m.lectureId);
                return (
                  <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{m.note}</p>
                      <p className="truncate text-sm text-muted-foreground">
                        <span className="font-mono text-primary">{fmtTime(m.time)}</span> · {l?.title ?? "Deleted lecture"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {l && <Link to="/lectures/$id" params={{ id: l.id }} className="rounded-lg bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground">Revisit</Link>}
                      <button onClick={() => actions.removeMoment(m.id)} aria-label="Remove moment" className="p-2 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-6 text-sm text-muted-foreground">No moments yet. Open a lecture and use the Bookmarks tab to save one.</p>
          )}
        </div>
      </section>
      <section>
        <h2 className="mb-3 font-semibold">Saved lectures</h2>
        {saved.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{saved.map((l) => <LectureCard key={l.id} lecture={l} />)}</div>
        ) : (
          <p className="text-sm text-muted-foreground">No saved lectures. Tap the bookmark icon on any lecture.</p>
        )}
      </section>
    </div>
  );
}

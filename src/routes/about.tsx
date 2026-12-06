import { createFileRoute, Link } from "@tanstack/react-router";
import { Footer, PublicHeader } from "@/components/PublicHeader";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About ClassRecall" },
      { name: "description", content: "The problem ClassRecall solves, how it works and how to record responsibly." },
      { property: "og:title", content: "About ClassRecall" },
      { property: "og:description", content: "Your lecture. Your time. Your learning." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: About,
});

const sections: [string, string[]][] = [
  ["The problem", [
    "Lectures move fast and students miss key explanations while taking notes.",
    "Illness, clashes or poor connectivity mean some classes are missed entirely.",
    "Revising from incomplete notes makes exam preparation harder.",
  ]],
  ["Our solution", [
    "ClassRecall lets students record lectures with permission and keep them organised by course.",
    "Recordings can be replayed at any time, with transcripts, summaries and bookmarks for revision.",
  ]],
  ["Main features", [
    "In-browser video and audio recording with pause and resume.",
    "Lecture library with search and course filters.",
    "Transcript and AI summary views (sample content in this prototype).",
    "Saved lectures and bookmarked moments.",
  ]],
  ["Benefits to students", [
    "Learn at your own pace and revisit difficult topics.",
    "Better exam preparation with key moments at your fingertips.",
    "More attention in class, less pressure to write everything down.",
  ]],
  ["Responsible recording & privacy", [
    "Always obtain permission from your lecturer and follow your institution's policy.",
    "Respect classmates' privacy and never share recordings publicly.",
    "Camera and microphone are only used when you choose to record.",
    "In this prototype, recordings stay in your browser and are never uploaded.",
  ]],
  ["Future development", [
    "Live AI transcription and summaries.",
    "Native mobile app for Android and iOS.",
    "Secure cloud sync and sharing with study groups.",
    "Lecturer accounts, course integration and quizzes generated from lectures.",
  ]],
];

function About() {
  return (
    <div className="bg-background">
      <PublicHeader />
      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto max-w-4xl px-4 py-16">
          <h1 className="text-4xl font-extrabold">About Class<span className="text-cyan">Recall</span></h1>
          <p className="mt-4 text-lg opacity-80">A smart video lecture recording app. Your lecture. Your time. Your learning.</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-4xl gap-5 px-4 py-14 md:grid-cols-2">
        {sections.map(([t, items]) => (
          <section key={t} className="rounded-2xl bg-card p-6 shadow-card">
            <h2 className="text-lg font-semibold text-navy">{t}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">{items.map((i) => <li key={i}>{i}</li>)}</ul>
          </section>
        ))}
        <div className="md:col-span-2"><Button asChild size="lg"><Link to="/dashboard">Open ClassRecall</Link></Button></div>
      </div>
      <Footer />
    </div>
  );
}

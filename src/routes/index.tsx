import { createFileRoute, Link } from "@tanstack/react-router";
import { Bookmark, BrainCircuit, FileText, FolderOpen, PlayCircle, ShieldCheck, Video, Clock, GraduationCap, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Footer, PublicHeader } from "@/components/PublicHeader";
import { Thumb } from "@/components/LectureCard";
import { courses, sampleLectures } from "@/lib/data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ClassRecall — Never Miss an Important Lecture Again" },
      { name: "description", content: "Record classroom lectures, organise recordings, replay lessons and bookmark key moments. Transcripts and summaries are coming soon." },
      { property: "og:title", content: "ClassRecall — Never Miss an Important Lecture Again" },
      { property: "og:description", content: "Your lecture. Your time. Your learning." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Video, title: "Record lectures", text: "Capture video and audio of your class straight from your browser." },
  { icon: FolderOpen, title: "Organise by course", text: "Every recording is filed under its course, lecturer and date." },
  { icon: PlayCircle, title: "Replay anytime", text: "Watch again at your own pace, wherever you are." },
  { icon: FileText, title: "Transcripts", text: "Coming soon: real speech-to-text transcripts of your recordings." },
  { icon: BrainCircuit, title: "AI summaries", text: "Coming soon: summaries generated from your actual recordings." },
  { icon: Bookmark, title: "Bookmarks", text: "Save important moments and revisit them before exams." },
];

function Landing() {
  return (
    <div className="bg-card">
      <PublicHeader />
      <section className="bg-navy text-navy-foreground">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-sidebar-accent px-3 py-1 text-xs font-semibold text-cyan">
              <Sparkles className="h-3 w-3" /> Your lecture. Your time. Your learning.
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-tight sm:text-5xl">
              Never Miss an Important <span className="text-cyan">Lecture</span> Again.
            </h1>
            <p className="mt-5 max-w-lg text-lg opacity-80">
              ClassRecall helps students record classroom lectures, organise recordings, replay lessons and revise
              using bookmarks — with transcripts and summaries coming soon — all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg" className="bg-cyan text-navy hover:bg-cyan/90">
                <Link to="/dashboard">Explore ClassRecall</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-navy-foreground/30 bg-transparent text-navy-foreground hover:bg-sidebar-accent hover:text-navy-foreground">
                <a href="#how">See How It Works</a>
              </Button>
            </div>
          </div>
          <DashboardPreview />
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-navy">Everything you need to revise smarter</h2>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="rounded-2xl border bg-card p-6 shadow-card">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-purple"><f.icon className="h-5 w-5" /></span>
              <h3 className="mt-4 font-semibold text-navy">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="scroll-mt-20 bg-background">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <h2 className="text-center text-3xl font-bold text-navy">How it works</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              ["Record", "Choose your course, add the lecture title and lecturer, then start recording."],
              ["Save & organise", "Your recording is saved on your device and filed under its course."],
              ["Replay & revise", "Watch again, read the transcript, review the summary and bookmark key moments."],
            ].map(([t, d], i) => (
              <div key={t} className="rounded-2xl bg-card p-6 shadow-card">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand font-bold text-primary-foreground">{i + 1}</span>
                <h3 className="mt-4 text-lg font-semibold text-navy">{t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-20 lg:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold text-navy">Built for students</h2>
          <ul className="mt-6 space-y-4">
            {[
              [Clock, "Learn at your own pace — pause, rewind and replay difficult parts."],
              [GraduationCap, "Prepare for exams with summaries and bookmarked moments."],
              [Sparkles, "Catch up on missed classes or moments you didn't fully understand."],
              [FileText, "Focus on understanding in class instead of copying every word."],
            ].map(([Icon, t]) => {
              const I = Icon as typeof Clock;
              return (
                <li key={t as string} className="flex gap-3">
                  <I className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <span>{t as string}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="min-w-0 rounded-2xl border-2 border-cyan/40 bg-background p-6">
          <ShieldCheck className="h-8 w-8 text-cyan" />
          <h3 className="mt-3 text-xl font-semibold text-navy">Privacy and permission</h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Always ask your lecturer and institution for permission before recording a class, and respect classmates who
            don't want to be filmed. ClassRecall asks for camera and microphone access only when you start recording, and
            your recordings stay on your own device — they are never uploaded.
          </p>
          <Button asChild className="mt-5 h-auto min-h-9 max-w-full whitespace-normal text-center" variant="outline"><Link to="/about">Read about responsible recording</Link></Button>
        </div>
      </section>
      <Footer />
    </div>
  );
}

function DashboardPreview() {
  const [a, b] = sampleLectures;
  return (
    <div className="rounded-2xl bg-card p-4 text-card-foreground shadow-2xl">
      <div className="mb-3 flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-record" /><span className="h-3 w-3 rounded-full bg-chart-5" /><span className="h-3 w-3 rounded-full bg-cyan" />
        <span className="ml-3 h-6 flex-1 rounded-md bg-muted" />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">{a && <Thumb lecture={a} />}<p className="mt-2 text-sm font-semibold">{a?.title}</p></div>
        <div className="space-y-2">
          {courses.slice(0, 3).map((c) => (
            <div key={c.id} className="rounded-lg bg-background p-2 text-xs"><p className="font-semibold">{c.code}</p><p className="truncate text-muted-foreground">{c.name}</p></div>
          ))}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs">
        {[["8", "Lectures"], ["4", "Courses"], ["2", "Bookmarks"]].map(([n, l]) => (
          <div key={l} className="rounded-lg bg-secondary p-2"><p className="text-lg font-bold text-purple">{n}</p>{l}</div>
        ))}
      </div>
      {b && <p className="sr-only">{b.title}</p>}
    </div>
  );
}

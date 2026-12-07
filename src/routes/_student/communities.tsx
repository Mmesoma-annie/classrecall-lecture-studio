import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, GraduationCap, LockKeyhole, ShieldCheck, Users } from "lucide-react";

export const Route = createFileRoute("/_student/communities")({
  head: () => ({ meta: [
    { title: "Communities — ClassRecall" },
    { name: "description", content: "Course communities, student study groups, lecturer communities and ClassRecall community guidelines." },
    { property: "og:title", content: "Communities — ClassRecall" },
    { property: "og:description", content: "Explore planned educational communities and responsible communication guidelines." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Communities,
});

function Communities() {
  return <div className="min-w-0 space-y-8">
    <header><h1 className="text-2xl font-bold text-navy">Communities</h1><p className="mt-1 text-sm text-muted-foreground">Learning together, responsibly.</p></header>
    <section className="flex items-start gap-3 border-y py-4"><LockKeyhole className="mt-1 h-5 w-5 shrink-0 text-purple" /><div className="min-w-0"><h2 className="font-semibold">Shared communities are not available yet</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">ClassRecall currently stores recordings on your device and has no user accounts or shared messaging service. Creating or joining groups, invitations, messages, announcements, shared materials and moderation will need secure accounts and online storage.</p></div></section>
    <section className="grid min-w-0 gap-4 md:grid-cols-3" aria-label="Community categories">
      {[
        { name: "Course Communities", Icon: BookOpen, color: "text-primary bg-primary/10", text: "University courses and subjects. Find relevant course groups and discuss lecture topics with other students." },
        { name: "Student Study Groups", Icon: Users, color: "text-purple bg-purple/10", text: "Student-created study circles with invitations, membership management and conversations about your studies." },
        { name: "Lecturer Communities", Icon: GraduationCap, color: "text-navy bg-cyan/20", text: "Academic discussions for lecturers, with announcements and approved teaching resources when sharing is available." },
      ].map(({ name, Icon, color, text }) => <article key={name} className="min-w-0 rounded-lg border bg-card p-5 shadow-card"><div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-lg ${color}`}><Icon className="h-5 w-5" /></div><h2 className="font-semibold text-navy">{name}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p><p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-purple"><LockKeyhole className="h-3 w-3" /> Planned · not connected</p></article>)}
    </section>
    <section className="border-t pt-6" aria-labelledby="community-guidelines"><h2 id="community-guidelines" className="flex items-center gap-2 text-lg font-semibold text-navy"><ShieldCheck className="h-5 w-5 text-purple" />Community Guidelines</h2>
      <ul className="mt-4 space-y-3 pl-5 text-sm leading-relaxed marker:text-purple list-disc">
        <li>Communicate respectfully and keep discussions constructive.</li>
        <li>No harassment, bullying, discrimination or personal attacks.</li>
        <li>No threats, inappropriate content or harmful material.</li>
        <li>No impersonation, scams or misleading identities.</li>
        <li>Respect other people’s privacy. Do not post personal information without consent.</li>
        <li>Never share private recordings or teaching materials without authorisation from the people involved.</li>
        <li>Report inappropriate content to group moderators when reporting becomes available.</li>
      </ul><p className="mt-4 text-xs text-muted-foreground">Reporting and administrator controls will be available alongside real shared groups, not before.</p>
    </section>
  </div>;
}
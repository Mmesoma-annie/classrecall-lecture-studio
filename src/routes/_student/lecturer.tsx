import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";

export const Route = createFileRoute("/_student/lecturer")({
  head: () => ({ meta: [{ title: "Lecturer dashboard — ClassRecall" }, { name: "description", content: "Lecturer tools and account approval status." }] }),
  component: LecturerDashboard,
});

function LecturerDashboard() {
  const { ready, userId, profile } = useAuth();
  const isAdmin = useQuery({
    queryKey: ["is-admin", userId], enabled: !!userId,
    queryFn: async () => (await supabase.rpc("has_role", { _user_id: userId!, _role: "admin" })).data === true,
  });
  if (!ready) return <p className="text-muted-foreground">Loading…</p>;
  if (!userId) return <Card title="Lecturer dashboard">Log in with a lecturer account to continue. <Button asChild className="mt-4"><Link to="/login">Log in</Link></Button></Card>;
  const status = profile?.lecturer_status;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Lecturer dashboard</h1>
      {profile?.account_type !== "lecturer" ? <Card title="Student account">This area is for lecturer accounts. Your account is a student account.</Card>
        : status === "approved" ? <>
          <Card title={`Welcome, ${profile.display_name}`}>Your lecturer account is approved. You can create lecturer communities in Communities.</Card>
          <Card title="Shared learning materials">Sharing approved materials with students is coming soon.</Card>
        </> : <Card title="Awaiting approval">
          {status === "rejected" ? "Your lecturer request was not approved. Contact your institution's ClassRecall administrator." : "An administrator must approve your lecturer account. Until then you can use the student features."}
        </Card>}
      {isAdmin.data && <Approvals />}
    </div>
  );
}

function Approvals() {
  const qc = useQueryClient();
  const pending = useQuery({
    queryKey: ["pending-lecturers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, display_name, username, university, department").eq("lecturer_status", "pending");
      if (error) throw error;
      return data;
    },
  });
  async function decide(id: string, lecturer_status: "approved" | "rejected") {
    const { error } = await supabase.from("profiles").update({ lecturer_status }).eq("id", id);
    if (error) toast.error("Could not update the request."); else toast.success(`Lecturer ${lecturer_status}.`);
    void qc.invalidateQueries({ queryKey: ["pending-lecturers"] });
  }
  return (
    <Card title="Administrator: lecturer requests">
      {!pending.data?.length ? "No pending requests." : (
        <ul className="divide-y">{pending.data.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <span className="min-w-0">{p.display_name} <span className="text-muted-foreground">@{p.username}{p.university ? ` · ${p.university}` : ""}</span></span>
            <span className="flex gap-2"><Button size="sm" onClick={() => void decide(p.id, "approved")}>Approve</Button><Button size="sm" variant="outline" onClick={() => void decide(p.id, "rejected")}>Reject</Button></span>
          </li>))}</ul>)}
    </Card>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border bg-card p-5 shadow-card"><h2 className="font-semibold text-navy">{title}</h2><div className="mt-2 text-sm text-muted-foreground">{children}</div></section>;
}

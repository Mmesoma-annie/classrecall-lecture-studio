import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { AuthCard } from "@/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { profileSchema } from "@/lib/auth-validation";

export const Route = createFileRoute("/complete-profile")({
  head: () => ({ meta: [{ title: "Complete your profile — ClassRecall" }, { name: "description", content: "Finish setting up your ClassRecall account." }, { name: "robots", content: "noindex" }] }),
  component: CompleteProfile,
});

function CompleteProfile() {
  const { ready, userId, email, profile } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [f, setF] = useState({ fullName: "", username: "", accountType: "student", university: "", department: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (profile?.profile_completed) void navigate({ to: profile.account_type === "lecturer" ? "/lecturer" : "/dashboard", replace: true });
  }, [profile, navigate]);

  if (!ready) return <AuthCard title="Complete your profile" subtitle="Loading your account…"><span /></AuthCard>;
  if (!userId) return (
    <AuthCard title="Complete your profile" subtitle="Your session was not found. Please verify your email first.">
      <Button asChild className="w-full"><Link to="/signup">Create an account</Link></Button>
    </AuthCard>
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    const r = profileSchema.safeParse(f);
    if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
    setBusy(true);
    const { data: free } = await supabase.rpc("username_available", { _username: r.data.username });
    if (free === false && profile?.username !== r.data.username) { setBusy(false); setErrors({ username: "That username is already taken" }); return; }
    const { error } = await supabase.from("profiles").update({
      display_name: r.data.fullName, username: r.data.username, account_type: r.data.accountType,
      university: r.data.university || null, department: r.data.department || null,
      lecturer_status: r.data.accountType === "lecturer" ? "pending" : "none", profile_completed: true,
    }).eq("id", userId!);
    setBusy(false);
    if (error) { setErrors({ form: error.code === "23505" ? "That username is already taken" : "Your profile could not be saved. Please try again." }); return; }
    await qc.invalidateQueries({ queryKey: ["profile"] });
    void navigate({ to: r.data.accountType === "lecturer" ? "/lecturer" : "/dashboard", replace: true });
  }

  const err = (k: string) => errors[k] ? <p role="alert" className="text-xs text-destructive">{errors[k]}</p> : null;
  return (
    <AuthCard title="Complete your profile" subtitle={`Email verified: ${email ?? ""}. Tell us a little about you.`}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5"><Label htmlFor="fullName">Full name</Label><Input id="fullName" value={f.fullName} onChange={set("fullName")} maxLength={60} autoComplete="name" />{err("fullName")}</div>
        <div className="space-y-1.5"><Label htmlFor="username">Username</Label><Input id="username" value={f.username} onChange={set("username")} maxLength={30} autoComplete="username" />{err("username")}</div>
        <fieldset className="space-y-1.5"><legend className="text-sm font-medium">I am a</legend>
          <div className="grid grid-cols-2 gap-2">{(["student", "lecturer"] as const).map((t) => (
            <label key={t} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-medium capitalize ${f.accountType === t ? "border-primary bg-primary/10 text-primary" : ""}`}>
              <input type="radio" name="accountType" value={t} checked={f.accountType === t} onChange={set("accountType")} className="sr-only" />{t}
            </label>))}</div>
          {f.accountType === "lecturer" && <p className="text-xs text-muted-foreground">Lecturer access must be approved by an administrator. Until then you can use ClassRecall's student features.</p>}
        </fieldset>
        <div className="space-y-1.5"><Label htmlFor="university">University <span className="text-muted-foreground">(optional)</span></Label><Input id="university" value={f.university} onChange={set("university")} maxLength={120} /></div>
        <div className="space-y-1.5"><Label htmlFor="department">Department or faculty <span className="text-muted-foreground">(optional)</span></Label><Input id="department" value={f.department} onChange={set("department")} maxLength={120} /></div>
        {err("form")}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Saving…" : "Create my account"}</Button>
      </form>
    </AuthCard>
  );
}

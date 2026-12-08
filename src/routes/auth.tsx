import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signInSchema, signUpSchema } from "@/lib/auth-validation";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — ClassRecall" },
    { name: "description", content: "Sign in or create a ClassRecall student or lecturer account to join communities." },
    { property: "og:title", content: "Sign in — ClassRecall" },
    { property: "og:description", content: "Student and lecturer accounts for ClassRecall communities." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AuthPage,
});

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({ email: "", password: "", username: "", displayName: "", accountType: "student" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setBusy(true);
    try {
      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(f.email.trim(), { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setSent("If an account exists for that email, a reset link is on its way.");
        return;
      }
      if (mode === "signin") {
        const r = signInSchema.safeParse(f);
        if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
        const { error } = await supabase.auth.signInWithPassword(r.data);
        if (error) throw error;
        void navigate({ to: "/communities" });
        return;
      }
      const r = signUpSchema.safeParse(f);
      if (!r.success) { setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message]))); return; }
      const { data: free } = await supabase.rpc("username_available", { _username: r.data.username });
      if (free === false) { setErrors({ username: "That username is already taken" }); return; }
      const { data, error } = await supabase.auth.signUp({
        email: r.data.email, password: r.data.password,
        options: { emailRedirectTo: window.location.origin + "/communities", data: { username: r.data.username, display_name: r.data.displayName, account_type: r.data.accountType } },
      });
      if (error) throw error;
      if (data.session) void navigate({ to: "/communities" });
      else setSent(`Check ${r.data.email} and click the confirmation link to finish creating your account.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally { setBusy(false); }
  }

  async function social(provider: "google" | "lovable") {
    const res = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin + "/communities" });
    if (res.error) { toast.error("Sign-in was not completed."); return; }
    if (res.redirected) return;
    void navigate({ to: "/communities" });
  }

  const err = (k: string) => errors[k] ? <p className="text-xs text-destructive">{errors[k]}</p> : null;
  const title = mode === "signup" ? "Create your account" : mode === "forgot" ? "Reset your password" : "Welcome back";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-card sm:p-8">
        <Link to="/" aria-label="ClassRecall home"><Logo /></Link>
        <h1 className="mt-6 text-2xl font-bold text-navy">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">Accounts are used for Communities. Your recordings stay on this device.</p>
        {sent ? <p role="status" className="mt-6 rounded-xl bg-primary/10 p-4 text-sm">{sent}</p> : (
          <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
            {mode === "signup" && <>
              <div className="space-y-1.5"><Label htmlFor="displayName">Display name</Label><Input id="displayName" value={f.displayName} onChange={set("displayName")} maxLength={60} />{err("displayName")}</div>
              <div className="space-y-1.5"><Label htmlFor="username">Username</Label><Input id="username" value={f.username} onChange={set("username")} maxLength={30} autoComplete="username" />{err("username")}</div>
              <fieldset className="space-y-1.5"><legend className="text-sm font-medium">I am a</legend>
                <div className="grid grid-cols-2 gap-2">{(["student", "lecturer"] as const).map((t) => (
                  <label key={t} className={`cursor-pointer rounded-xl border p-3 text-center text-sm font-medium capitalize ${f.accountType === t ? "border-primary bg-primary/10 text-primary" : ""}`}>
                    <input type="radio" name="accountType" value={t} checked={f.accountType === t} onChange={set("accountType")} className="sr-only" />{t}
                  </label>))}</div>
              </fieldset>
            </>}
            <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={f.email} onChange={set("email")} autoComplete="email" />{err("email")}</div>
            {mode !== "forgot" && <div className="space-y-1.5"><Label htmlFor="password">Password</Label><Input id="password" type="password" value={f.password} onChange={set("password")} autoComplete={mode === "signup" ? "new-password" : "current-password"} />{err("password")}</div>}
            <Button type="submit" className="w-full" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create account" : mode === "forgot" ? "Send reset link" : "Sign in"}</Button>
          </form>
        )}
        {mode !== "forgot" && !sent && <>
          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
          <div className="grid gap-2">
            <button type="button" onClick={() => void social("google")} className="flex h-10 items-center justify-center gap-2.5 rounded-md border border-[#747775] bg-white px-3 text-sm font-medium text-[#1F1F1F]"><GoogleG />Continue with Google</button>
            <Button type="button" variant="outline" onClick={() => void social("lovable")}><LovableMark />Continue with Lovable</Button>
          </div>
        </>}
        <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
          {mode === "signin" ? <>
            <button className="text-primary" onClick={() => setMode("signup")}>Create an account</button>
            <button className="text-muted-foreground" onClick={() => setMode("forgot")}>Forgot password?</button>
          </> : <button className="text-primary" onClick={() => { setMode("signin"); setSent(null); }}>Back to sign in</button>}
        </div>
      </div>
    </div>
  );
}

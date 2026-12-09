import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { AuthCard } from "@/components/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { homeFor } from "@/hooks/use-auth";
import { friendlyAuthError, MAX_CODE_ATTEMPTS, otpSchema, RESEND_COOLDOWN } from "@/lib/auth-validation";

const search = z.object({
  email: z.string().default("").catch(""),
  mode: z.string().default("login").catch("login"),
  sent: z.number().default(0).catch(0),
});

export const Route = createFileRoute("/verify")({
  validateSearch: search,
  head: () => ({ meta: [{ title: "Verify your email — ClassRecall" }, { name: "description", content: "Enter the verification code sent to your email." }, { name: "robots", content: "noindex" }] }),
  component: Verify,
});

function Verify() {
  const { email, mode } = Route.useSearch();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [wait, setWait] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  if (!email) {
    return <AuthCard title="Verify your email" subtitle="Start by entering your email address."><Button asChild className="w-full"><Link to="/login">Go to log in</Link></Button></AuthCard>;
  }
  const locked = attempts >= MAX_CODE_ATTEMPTS;

  async function verify(e: FormEvent) {
    e.preventDefault();
    setError(null); setInfo(null);
    const r = otpSchema.safeParse(code);
    if (!r.success) { setError(r.error.issues[0]?.message ?? "Enter the code"); return; }
    setBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({ email, token: r.data, type: "email" });
    if (error || !data.user) {
      setBusy(false);
      setAttempts((a) => a + 1);
      setError(friendlyAuthError(error?.message ?? "invalid"));
      return;
    }
    void navigate({ to: await homeFor(data.user.id), replace: true });
  }

  async function resend() {
    setError(null); setInfo(null); setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email, options: { shouldCreateUser: mode === "signup", emailRedirectTo: `${window.location.origin}/complete-profile` },
    });
    setBusy(false);
    if (error) { setError(friendlyAuthError(error.message)); return; }
    setAttempts(0); setCode(""); setWait(RESEND_COOLDOWN);
    setInfo("A new code is on its way. Earlier codes no longer work.");
  }

  return (
    <AuthCard title="Check your email" subtitle={`We sent a message to ${email}. Enter its verification code below, or open the sign-in link it contains on this device.`}>
      <form onSubmit={verify} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="code">Verification code</Label>
          <Input id="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} disabled={locked}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} className="text-center text-lg tracking-[0.4em]" />
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {locked && <p role="alert" className="text-sm text-destructive">Too many incorrect attempts. Request a new code to continue.</p>}
        {info && <p role="status" className="text-sm text-primary">{info}</p>}
        <Button type="submit" className="w-full" disabled={busy || locked}>{busy ? "Checking…" : "Verify and continue"}</Button>
      </form>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
        <button type="button" onClick={() => void resend()} disabled={busy || wait > 0} className="font-medium text-primary disabled:text-muted-foreground">
          {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
        </button>
        <Link to={mode === "signup" ? "/signup" : "/login"} className="text-muted-foreground">Use a different email</Link>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Codes expire after a short time and can be used once. Check your spam folder if nothing arrives.</p>
    </AuthCard>
  );
}

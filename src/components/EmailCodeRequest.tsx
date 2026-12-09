import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { emailSchema, friendlyAuthError } from "@/lib/auth-validation";

/** Step 1 of passwordless sign-in: send a one-time code to the email address. */
export function EmailCodeRequest({ mode }: { mode: "signup" | "login" }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const r = emailSchema.safeParse(email);
    if (!r.success) { setError(r.error.issues[0]?.message ?? "Enter a valid email"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: r.data,
      options: { shouldCreateUser: mode === "signup", emailRedirectTo: `${window.location.origin}/complete-profile` },
    });
    setBusy(false);
    if (error) { setError(friendlyAuthError(error.message)); return; }
    void navigate({ to: "/verify", search: { email: r.data, mode, sent: Date.now() } });
  }

  return (
    <>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input id="email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "email-error" : undefined} />
          {error && <p id="email-error" role="alert" className="text-xs text-destructive">{error}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Sending code…" : "Send verification code"}</Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        {mode === "signup" ? <>Already have an account? <Link to="/login" className="font-medium text-primary">Log in</Link></>
          : <>New to ClassRecall? <Link to="/signup" className="font-medium text-primary">Create an account</Link></>}
      </p>
    </>
  );
}

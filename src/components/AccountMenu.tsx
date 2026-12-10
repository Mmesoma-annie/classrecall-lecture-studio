import { Link, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { initials, useAuth } from "@/hooks/use-auth";

/** Header account control: Log in when signed out, initials + Log out when signed in. */
export function AccountMenu() {
  const { ready, userId, profile, signOut } = useAuth();
  const navigate = useNavigate();
  if (!ready) return <div className="h-9 w-9 shrink-0" />;
  if (!userId) return <Link to="/login" className="shrink-0 rounded-xl border px-3 py-2 text-sm font-medium hover:bg-accent">Log in</Link>;
  const name = profile?.display_name ?? "";
  return (
    <div className="flex shrink-0 items-center gap-1">
      <span title={name} className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-primary-foreground">{initials(name)}</span>
      <button type="button" aria-label="Log out" title="Log out" className="rounded-lg p-2 hover:bg-accent"
        onClick={async () => { await signOut(); void navigate({ to: "/login" }); }}>
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Bookmark, Home, Info, LayoutDashboard, Library, Menu, Search, Users, Video, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "./Logo";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { NotificationBell } from "./NotificationBell";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/lectures", label: "My Lectures", icon: Library },
  { to: "/record", label: "Record Lecture", icon: Video },
  { to: "/bookmarks", label: "Bookmarks", icon: Bookmark },
  { to: "/communities", label: "Communities", icon: Users },
  { to: "/about", label: "About", icon: Info },
  { to: "/", label: "Home page", icon: Home },
] as const;

function NavLinks({ onNav }: { onNav?: () => void }) {
  const path = useRouterState({ select: (r) => r.location.pathname });
  return (
    <nav className="flex flex-col gap-1">
      {nav.map((n) => {
        const active = n.to === "/" ? path === "/" : path.startsWith(n.to);
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNav}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-sidebar-primary text-sidebar-primary-foreground" : "hover:bg-sidebar-accent",
            )}
          >
            <n.icon className="h-4 w-4" /> {n.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen w-full">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col gap-8 bg-sidebar p-4 text-sidebar-foreground lg:flex">
        <div className="px-2 pt-2"><Logo light /></div>
        <NavLinks />
        <div className="mt-auto rounded-xl bg-sidebar-accent p-4 text-xs">
          <p className="font-semibold text-sidebar-accent-foreground">Record responsibly</p>
          <p className="mt-1 opacity-75">Always get your lecturer's permission before recording.</p>
        </div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col gap-8 bg-sidebar p-4 text-sidebar-foreground">
            <div className="flex items-center justify-between px-2 pt-2">
              <Logo light />
              <button onClick={() => setOpen(false)} aria-label="Close menu"><X /></button>
            </div>
            <NavLinks onNav={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 grid h-16 min-w-0 grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] items-center gap-2 border-b bg-card/90 px-4 backdrop-blur sm:gap-3 lg:flex">
          <Button variant="ghost" size="icon" className="shrink-0 rounded-lg lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></Button>
          <form
            className="relative min-w-0 max-w-md flex-1"
            onSubmit={(e) => {
              e.preventDefault();
              void navigate({ to: "/lectures", search: { q: q.trim() || undefined } });
            }}
          >
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search lectures, courses, lecturers…"
              aria-label="Search lectures"
              className="h-10 w-full min-w-0 rounded-xl border bg-background pl-9 pr-3 text-sm outline-hidden focus:ring-2 focus:ring-ring"
            />
          </form>
          <Link to="/record" aria-label="Record lecture" className="ml-auto flex shrink-0 items-center gap-2 rounded-xl bg-record px-3 py-2 text-sm font-semibold text-destructive-foreground hover:opacity-90">
            <span className="h-2 w-2 rounded-full bg-destructive-foreground" /> <span className="hidden sm:inline">Record</span>
          </Link>
          <NotificationBell />
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-primary-foreground">NA</div>
        </header>
        <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

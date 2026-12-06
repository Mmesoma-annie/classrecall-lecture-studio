import { Link } from "@tanstack/react-router";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#2861C5" />
      <path d="M8 10h11a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z" fill="#fff" />
      <path d="M21 14l5-3v10l-5-3z" fill="#38C5D5" />
      <circle cx="13.5" cy="16" r="2.5" fill="#E94355" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2 font-bold tracking-tight">
      <LogoMark />
      <span className={light ? "text-navy-foreground" : "text-navy"}>
        Class<span className="text-cyan">Recall</span>
      </span>
    </Link>
  );
}

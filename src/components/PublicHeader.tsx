import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./Logo";
import { Button } from "./ui/button";

export function PublicHeader() {
  const [open, setOpen] = useState(false);
  const links = (
    <>
      <a href="/#features" className="hover:text-primary">Features</a>
      <a href="/#how" className="hover:text-primary">How it works</a>
      <Link to="/about" className="hover:text-primary">About</Link>
      <Link to="/lectures" className="hover:text-primary">Lectures</Link>
    </>
  );
  return (
    <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">{links}</nav>
        <div className="flex items-center gap-2">
          <Link to="/login" className="hidden text-sm font-medium hover:text-primary sm:inline">Log in</Link>
          <Button asChild className="hidden sm:inline-flex"><Link to="/signup">Create account</Link></Button>
          <button className="rounded-lg p-2 md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-3 border-t px-4 py-4 text-sm font-medium md:hidden" onClick={() => setOpen(false)}>
          {links}
          <Link to="/login">Log in</Link>
          <Link to="/signup" className="text-primary">Create account →</Link>
          <Link to="/dashboard">Open app</Link>
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="bg-navy text-navy-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 text-sm opacity-70">Your lecture. Your time. Your learning.</p>
        </div>
        <div className="flex flex-col gap-2 text-sm opacity-80">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/lectures">My Lectures</Link>
          <Link to="/record">Record Lecture</Link>
        </div>
        <div className="flex flex-col gap-2 text-sm opacity-80">
          <Link to="/bookmarks">Bookmarks</Link>
          <Link to="/about">About ClassRecall</Link>
          <p className="opacity-70">© 2026 ClassRecall — academic prototype</p>
        </div>
      </div>
    </footer>
  );
}

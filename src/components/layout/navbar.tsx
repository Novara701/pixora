"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Aperture, ArrowUpRight, Menu, X } from "lucide-react";
import { useAuth } from "@/auth-provider";
import { Button } from "@/components/ui/button";

const workspaceLinks = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/creations", label: "Creations" },
  { href: "/favorites", label: "Favorites" },
  { href: "/studio", label: "Studio" },
  { href: "/settings", label: "Settings" },
];

export function Navbar() {
  const { user, logout, isLoading } = useAuth();
  const pathname = usePathname();
  const [openForPath, setOpenForPath] = useState<string | null>(null);
  const isOpen = openForPath === pathname;
  const links = [{ href: "/explore", label: "Guide" }, ...(user ? workspaceLinks : [])];

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md ${pathname === "/" ? "landing-nav" : ""}`}>
      <nav aria-label="Main navigation" className="editorial-shell flex h-16 items-center justify-between gap-2 sm:gap-4">
        <Link href="/" aria-label="Pixora home" className="flex shrink-0 items-center gap-2.5 text-xl font-semibold tracking-tight">
          <span className="pixora-nav-mark"><Aperture size={20} /></span>
          Pixora
        </Link>

        <div className="hidden items-center gap-5 lg:flex">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              className="editorial-link aria-[current=page]:text-accent">{label}</Link>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {!isLoading && !user && <Link href="/login" className="hidden text-sm font-semibold text-muted-foreground hover:text-accent min-[440px]:inline-flex">Log in</Link>}
          <Button variant="accent" size="sm" className="px-2.5 sm:px-4" asChild><Link href="/generate">Workspace <ArrowUpRight className="ml-1.5 h-4 w-4" /></Link></Button>
          {user && <Button variant="ghost" className="hidden lg:inline-flex" size="sm" onClick={logout}>Log out</Button>}
          <button type="button" aria-label={isOpen ? "Close menu" : "Open menu"} aria-expanded={isOpen}
            aria-controls="mobile-navigation" className="grid h-9 w-9 place-items-center rounded-md hover:bg-surface lg:hidden"
            onClick={() => setOpenForPath(isOpen ? null : pathname)}>
            {isOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </nav>
      {isOpen && (
        <div id="mobile-navigation" className="editorial-shell grid gap-1 border-t border-border py-3 lg:hidden">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}
              onClick={() => setOpenForPath(null)} className="rounded-md px-3 py-2 hover:bg-surface aria-[current=page]:text-accent">{label}</Link>
          ))}
          {user ? (
            <button type="button" className="rounded-md px-3 py-2 text-left hover:bg-surface" onClick={() => { setOpenForPath(null); void logout(); }}>Log out</button>
          ) : (
            <Link href="/login" onClick={() => setOpenForPath(null)} className="rounded-md px-3 py-2 hover:bg-surface">Log in</Link>
          )}
        </div>
      )}
    </header>
  );
}

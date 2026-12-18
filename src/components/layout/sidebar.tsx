"use client";

import Link from "next/link";
import { useAuth } from "@/auth-provider";
import { Avatar } from "@/components/ui/avatar-badge";
import {
  Image as ImageIcon,
  Play,
  Palette,
  LayoutGrid,
  Heart,
  Settings,
  User as UserIcon,
  LogOut,
  CreditCard,
  Layout,
  ArrowRight,
} from "lucide-react";

const navItems = [
  { label: "Dashboard", href: "/dashboard", icon: Layout },
  { label: "Create Image", href: "/generate?mode=image", icon: ImageIcon },
  { label: "Create Video", href: "/generate?mode=video", icon: Play },
  { label: "Creative Studio", href: "/studio", icon: Palette },
  { label: "My Creations", href: "/creations", icon: LayoutGrid },
  { label: "Favorites", href: "/favorites", icon: Heart },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ credits }: { credits: number }) {
  const { user, logout } = useAuth();

  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 fixed lg:top-16 lg:bottom-0 lg:left-0 z-40 overflow-y-auto border-r border-border bg-surface">
      <div className="flex h-16 items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-accent flex items-center justify-center">
            <span className="text-background font-display font-bold text-[10px]">P</span>
          </div>
          <span className="font-display font-bold text-lg tracking-tighter">Pixora</span>
        </Link>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground hover:bg-surface-hover hover:text-accent transition-colors"
          >
            <item.icon className="h-4 w-4" /> {item.label}
          </Link>
        ))}
      </nav>

      <div className="p-6 border-t border-border">
        <div className="flex items-center gap-3 mb-6">
          <Avatar src={user?.image ?? undefined} alt={user?.name ?? "User"} className="h-9 w-9" />
          <div>
            <p className="text-sm font-medium text-foreground">{user?.name}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-surface-hover p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-muted-foreground">Credit balance</span>
            <span className="text-xs font-medium text-accent">{credits}</span>
          </div>
          <div className="w-full bg-border rounded-full h-1.5">
            <div className="bg-accent h-1.5 rounded-full" style={{ width: Math.min(credits / 1000, 1) * 100 }} />
          </div>
          <p className="text-xs text-muted-foreground mt-2">Credits reset monthly on your plan.</p>
        </div>
        <div className="mt-6">
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm font-medium text-foreground hover:bg-surface-hover transition-colors"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>
    </aside>
  );
}

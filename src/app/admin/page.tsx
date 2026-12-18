"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/auth-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/avatar-badge";
import { User as UserIcon, LayoutGrid, Clock, Settings, Users, AlertCircle, CreditCard } from "lucide-react";
import Link from "next/link";

interface Stats {
  totalUsers: number;
  totalGenerations: number;
  totalCredits: number;
  failedGenerations: number;
}
interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  credits: number;
  createdAt: string;
}
interface AdminGen {
  id: string;
  userId: string;
  type: string;
  status: string;
  prompt: string;
  creditsCost: number;
  createdAt: string;
  errorMessage: string | null;
}

export default function AdminPage() {
  const [data, setData] = useState<{ users: AdminUser[]; stats: Stats; generations: AdminGen[] } | null>(null);
  const [tab, setTab] = useState<"overview" | "users" | "generations" | "providers">("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { user, isLoading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    fetch("/api/admin/stats", { credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Admin access required.");
        return res.json();
      })
      .then((d) => { setData(d); setLoading(false); })
      .catch((err) => { setError(err instanceof Error ? err.message : "Failed to load admin data."); setLoading(false); });
  }, []);

  const updateUser = async (user: AdminUser, field: string, value: unknown) => {
    try {
      const res = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Update failed");
      setData((d) => {
        if (!d) return d;
        return {
          ...d,
          users: d.users.map((u) => (u.id === user.id ? { ...u, [field]: value } : u)),
        };
      });
    } catch {
      alert("Failed to update user.");
    }
  };

  const TABS = [
    { id: "overview" as const, label: "Overview", icon: <UserIcon className="mr-2 h-4 w-4" /> },
    { id: "users" as const, label: "Users", icon: <Users className="mr-2 h-4 w-4" /> },
    { id: "generations" as const, label: "Generations", icon: <LayoutGrid className="mr-2 h-4 w-4" /> },
    { id: "providers" as const, label: "Providers", icon: <Settings className="mr-2 h-4 w-4" /> },
  ] as const;

  if (loading || authLoading) {
    return (
      <div className="flex flex-col min-h-full">
        <div className="px-6 py-20">Loading admin dashboard…</div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col min-h-full">
        <div className="px-6 py-20 text-center">
          <div className="rounded-xl border border-destructive bg-destructive/10 p-8 inline-block">
            <AlertCircle className="mx-auto h-10 w-10 text-destructive mb-3" />
            <h2 className="text-sm font-semibold text-destructive">Access denied</h2>
            <p className="text-xs text-destructive/60">{error}</p>
          </div>
        </div>
      </div>
    );
  }
  if (!data) return null;

  const { users, stats, generations } = data;

  return (
    <div className="flex flex-col min-h-full">
      <div>
        <main className="px-6 py-8 lg:px-8 lg:py-10">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-sm text-muted-foreground">Platform oversight and configuration.</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Users</span>
                </div>
                <CardTitle className="text-2xl">{stats.totalUsers}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <LayoutGrid className="h-5 w-5 text-muted-foreground" />
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Generations</span>
                </div>
                <CardTitle className="text-2xl">{stats.totalGenerations}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <CreditCard className="h-5 w-5 text-muted-foreground" />
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Credits in circulation</span>
                </div>
                <CardTitle className="text-2xl">{stats.totalCredits}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <AlertCircle className="h-5 w-5 text-muted-foreground" />
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Failed generations</span>
                </div>
                <CardTitle className="text-2xl">{stats.failedGenerations}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 border-b border-border mb-8">
            {TABS.map((t) => (
              <Button
                key={t.id}
                variant={tab === t.id ? "accent" : "outline"}
                size="sm"
                onClick={() => setTab(t.id)}
                className="rounded-none px-4 py-3 text-sm"
              >
                {t.icon}{t.label}
              </Button>
            ))}
          </div>

          {/* Overview */}
          {tab === "overview" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card>
                <CardHeader>
                  <CardTitle>Recent users</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {users.slice(0, 8).map((u) => (
                      <div key={u.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-surface flex items-center justify-center text-xs font-medium">{u.name.charAt(0)}</div>
                          <div>
                            <div className="font-medium text-foreground">{u.name}</div>
                            <div className="text-xs text-muted-foreground">{u.email}</div>
                          </div>
                        </div>
                        <Badge variant={u.role === "admin" ? "accent" : "muted"} className="text-[10px]">
                          {u.role}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Recent generations</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {generations.slice(0, 8).map((g) => (
                      <div key={g.id} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-3">
                          <Badge variant="muted" className="text-[10px] px-2 py-1">{g.type}</Badge>
                          <div className="text-xs text-foreground truncate" style={{ maxWidth: 180 }}>{g.prompt}</div>
                        </div>
                        <Badge variant={g.status === "succeeded" ? "success" : "destructive"} className="text-[10px] px-2 py-1">
                          {g.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Users */}
          {tab === "users" && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>User management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="pb-3 text-muted-foreground">User</th>
                        <th className="pb-3 text-muted-foreground">Role</th>
                        <th className="pb-3 text-muted-foreground">Credits</th>
                        <th className="pb-3 text-muted-foreground">Joined</th>
                        <th className="pb-3 text-muted-foreground text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-surface-hover transition-colors">
                          <td className="py-3">
                            <div className="font-medium text-foreground">{u.name}</div>
                            <div className="text-xs text-muted-foreground">{u.email}</div>
                          </td>
                          <td className="py-3">
                            <select
                              value={u.role}
                              onChange={(e) => updateUser(u, "role", e.target.value)}
                              className="bg-transparent border-none text-sm text-foreground focus:outline-none"
                            >
                              <option value="user">User</option>
                              <option value="admin">Administrator</option>
                            </select>
                          </td>
                          <td className="py-3">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-foreground">{u.credits}</span>
                              <Button size="sm" onClick={() => {
                                const v = window.prompt(`Set credits for ${u.name} (current: ${u.credits})`, String(u.credits));
                                if (v !== null) updateUser(u, "credits", Number(v));
                              }}>Adjust</Button>
                            </div>
                          </td>
                          <td className="py-3 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="py-3 text-right">
                            <Badge variant={u.role === "admin" ? "accent" : "muted"} className="text-[10px]">{u.role}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Generations */}
          {tab === "generations" && (
            <Card>
              <CardHeader className="flex items-center justify-between">
                <CardTitle>Generation log</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="pb-3 text-muted-foreground">Prompt</th>
                        <th className="pb-3 text-muted-foreground">Type</th>
                        <th className="pb-3 text-muted-foreground">Status</th>
                        <th className="pb-3 text-muted-foreground">Credits</th>
                        <th className="pb-3 text-muted-foreground text-right">Error</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {generations.map((g) => (
                        <tr key={g.id} className="hover:bg-surface-hover transition-colors">
                          <td className="py-3 text-xs text-foreground truncate" style={{ maxWidth: 260 }} title={g.prompt}>{g.prompt}</td>
                          <td className="py-3"><Badge variant="muted" className="text-[10px] px-2 py-1">{g.type}</Badge></td>
                          <td className="py-3"><Badge variant={g.status === "succeeded" ? "success" : g.status === "failed" ? "destructive" : "accent"} className="text-[10px] px-2 py-1">{g.status}</Badge></td>
                          <td className="py-3 text-xs text-muted-foreground">{g.creditsCost}</td>
                          <td className="py-3 text-right text-xs">{g.errorMessage ? <span className="text-destructive">{truncate(g.errorMessage, 40)}</span> : <span className="text-muted-foreground">—</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Providers */}
          {tab === "providers" && (
            <Card>
              <CardHeader>
                <CardTitle>AI provider configuration</CardTitle>
                <CardDescription>
                  Configure, enable, or disable AI providers. API keys are read from environment variables.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Providers are managed via the <code className="bg-surface-hover px-1.5 rounded">/api/providers</code> endpoint and environment variables
                  (<code>OPENAI_API_KEY</code>, <code>GOOGLE_API_KEY</code>, <code>RUNWAY_API_KEY</code>). The <span className="font-mono">demo</span> provider is always enabled for development.
                </p>
                <div className="space-y-3">
                  {["demo", "openai", "google", "runway"].map((p) => (
                    <div key={p} className="flex items-center justify-between p-3 rounded-lg border border-border bg-surface">
                      <div>
                        <div className="text-sm font-medium text-foreground">{p.charAt(0).toUpperCase() + p.slice(1)}</div>
                        <div className="text-xs text-muted-foreground">{p === "demo" ? "Built-in (always on)" : "Requires API key"}</div>
                      </div>
                      <Badge variant={p === "demo" ? "success" : "muted"} className="text-[10px] px-2 py-1">
                        {p === "demo" ? "Enabled" : "Not configured"}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  );
}

function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trim()}…`;
}

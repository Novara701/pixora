"use client";

import { useState } from "react";
import { useAuth } from "@/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/inputs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/avatar-badge";
import { User as UserIcon, Lock, CreditCard, LogOut } from "lucide-react";

export default function SettingsPage() {
  const { user, logout, isAuthenticated, isLoading } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const updateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to update profile");
      setMessage("Profile updated.");
      setMessageType("success");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Update failed.");
      setMessageType("error");
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    if (newPassword.length < 6) {
      setMessage("New password must be at least 6 characters.");
      setMessageType("error");
      return;
    }
    try {
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
        credentials: "include",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to change password");
      }
      setMessage("Password changed.");
      setMessageType("success");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Password change failed.");
      setMessageType("error");
    }
  };

  if (isLoading) return null;

  return (
    <div className="flex flex-col min-h-full">
      <div>
        <main className="px-6 py-8 lg:px-8 lg:py-10">
          <h1 className="text-2xl font-display font-bold text-foreground mb-8">Account settings</h1>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <UserIcon className="h-4 w-4" /> Profile
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={updateProfile} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Full name</Label>
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} disabled={!isAuthenticated()} />
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Label>Email</Label>
                      <span className="ml-auto text-muted-foreground">{user?.email}</span>
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <Label>Member since</Label>
                      <span className="ml-auto text-muted-foreground">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "-"}</span>
                    </div>
                    <Button type="submit" disabled={!isAuthenticated()}>
                      Save changes
                    </Button>
                  </form>
                </CardContent>
              </Card>

              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="h-4 w-4" /> Change password
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <form onSubmit={changePassword} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="currentPassword">Current password</Label>
                      <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} disabled={!isAuthenticated()} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="newPassword">New password</Label>
                      <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} disabled={!isAuthenticated()} />
                    </div>
                    <Button type="submit" disabled={!isAuthenticated()}>
                      Change password
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" /> Credits & plan
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-xl border border-border bg-surface p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-muted-foreground">Credit balance</span>
                      <span className="text-xl font-bold text-accent">—</span>
                    </div>
                    <div className="w-full bg-border rounded-full h-1.5" />
                    <p className="text-xs text-muted-foreground mt-2">Credit balance loads after sign in.</p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface p-4">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Subscription</p>
                    <div className="flex items-center gap-2">
                      <Badge variant="muted" className="text-[10px] px-2 py-1">Free</Badge>
                      <span className="ml-auto text-xs text-muted-foreground">50 credits / month</span>
                    </div>
                  </div>
                  <Card className="border-destructive bg-destructive/5 p-4">
                    <div className="flex items-start gap-3">
                      <LogOut className="h-4 w-4 mt-0.5 text-destructive" />
                      <div>
                        <p className="text-sm font-medium text-destructive">Delete account</p>
                        <p className="text-xs text-destructive/60">Permanently remove your account and data.</p>
                      </div>
                    </div>
                  </Card>
                </CardContent>
              </Card>
            </div>
          </div>

          {message && (
            <div className={"mt-6 rounded-lg p-3 text-xs font-medium " + (messageType === "success" ? "border border-success/30 bg-success/5 text-success" : "border border-destructive/30 bg-destructive/5 text-destructive")}>
              {message}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

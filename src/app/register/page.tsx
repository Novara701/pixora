"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { afterAuthentication } from "@/lib/generation-draft";
import { useAuth } from "@/auth-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/inputs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Mail, Lock, User as UserIcon } from "lucide-react";

export default function RegisterPage() {
  const { register, isLoading } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError("");
    setSubmitting(true);
    try {
      await register(email, name, password);
      router.push(afterAuthentication());
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-6 py-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">Create your account</CardTitle>
          <CardDescription>Start generating images and videos with Pixora AI.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <div role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative space-y-2">
              <Label htmlFor="name">Full name</Label>
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <UserIcon className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input id="name" type="text" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} className="pl-10" />
            </div>
            <div className="relative space-y-2">
              <Label htmlFor="email">Email address</Label>
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <Mail className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="pl-10" />
            </div>
            <div className="relative space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="absolute left-3 top-1/2 -translate-y-1/2">
                <Lock className="h-4 w-4 text-muted-foreground" />
              </div>
              <Input id="password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="pl-10" />
              <p className="text-xs text-muted-foreground">At least 6 characters</p>
            </div>
            <Button type="submit" variant="accent" className="w-full" isLoading={submitting} disabled={isLoading}>
              Create account
            </Button>
          </form>
          <p className="text-xs text-center text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-accent font-medium hover:text-accent-hover">
              Sign in
            </Link>
          </p>
        </CardContent>

      </Card>
    </div>
  );
}

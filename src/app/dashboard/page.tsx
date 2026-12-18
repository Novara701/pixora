import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getCreditAccount } from "@/lib/credits";
import { repo } from "@/lib/db";
import { Sidebar } from "@/components/layout/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreationCard } from "@/components/creation-card";
import { Image as ImageIcon, Play, Clock, Palette } from "lucide-react";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const user = session.user;
  const account = await getCreditAccount(user.id);
  const credits = account?.balance ?? 0;
  const generations = (await repo.generations.findBy((g) => g.userId === user.id)).sort((first, second) => second.createdAt.localeCompare(first.createdAt)).slice(0, 6);

  return (
    <div className="flex flex-col lg:ml-64 min-h-full">
      <div>
        <Sidebar credits={credits} />

        <main className="px-6 py-8">
          <div className="mb-8">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-display font-bold text-foreground">Dashboard</h1>
              <span className="ml-auto flex items-center gap-3 rounded-lg border border-border bg-surface px-4 py-2.5">
                <span className="text-xs font-medium text-muted-foreground">Credits</span>
                <span className="text-xl font-bold text-accent">{credits}</span>
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Welcome back, {user.name}. Here&apos;s what you&apos;ve been creating.
            </p>
          </div>

          {/* Quick actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <Card className="group hover:border-accent transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-accent/10 p-3 text-accent">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Image</span>
                </div>
                <CardTitle className="text-base">Create Image</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Generate images from text or reference images.</p>
                <Button variant="outline" asChild size="sm">
                  <Link href="/generate?mode=image">Create image <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span></Link>
                </Button>
              </CardContent>
            </Card>
            <Card className="group hover:border-accent transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-accent/10 p-3 text-accent">
                    <Play className="h-5 w-5" />
                  </div>
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Video</span>
                </div>
                <CardTitle className="text-base">Create Video</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Generate cinematic videos from your description.</p>
                <Button variant="outline" asChild size="sm">
                  <Link href="/generate?mode=video">Create video <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span></Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-accent/10 p-3 text-accent">
                    <Palette className="h-5 w-5" />
                  </div>
                  <span className="ml-auto text-xs font-medium text-muted-foreground">Studio</span>
                </div>
                <CardTitle className="text-base">Creative Studio</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">Upscale, enhance, remove objects, replace backgrounds.</p>
                <Button variant="outline" asChild size="sm">
                  <Link href="/studio">Open studio <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span></Link>
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-accent/10 p-3 text-accent">
                    <Clock className="h-5 w-5" />
                  </div>
                  <span className="ml-auto text-xs font-medium text-muted-foreground">History</span>
                </div>
                <CardTitle className="text-base">My Creations</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">View, download, and reuse your past generations.</p>
                <Button variant="outline" asChild size="sm">
                  <Link href="/creations">View all <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span></Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent generations */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Recent generations</h2>
              <p className="text-sm text-muted-foreground">Your most recent creations.</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link href="/creations">View all</Link>
            </Button>
          </div>

          {generations.length === 0 ? (
            <Card className="text-center py-16">
              <CardContent>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-accent/10 text-accent mb-4">
                  <ImageIcon className="h-8 w-8" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">No creations yet</h3>
                <p className="text-sm text-muted-foreground">Generate your first image or video to see it here.</p>
                <div className="mt-6 flex justify-center">
                  <Button variant="accent" asChild>
                    <Link href="/generate">Create now</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {generations.map((generation) => (
                <CreationCard key={generation.id} generation={generation} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

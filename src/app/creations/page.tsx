import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { repo } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Clock } from "lucide-react";
import { CreationCard } from "@/components/creation-card";

export default async function CreationsPage({ searchParams }: { searchParams: { type?: string } }) {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = session.user;

  const type = searchParams.type === "image" || searchParams.type === "video" ? searchParams.type : null;
  const generations = (await repo.generations.findBy((g) => g.userId === user.id && (!type || g.type === type)))
    .sort((first, second) => second.createdAt.localeCompare(first.createdAt));

  return (
    <div className="flex flex-col min-h-full">
      <div>
        <main className="editorial-shell py-10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl font-display font-bold text-foreground">My Creations</h1>
              <p className="text-sm text-muted-foreground">
                View, download, and manage your generated images and videos.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="accent" asChild>
                <Link href="/generate">Create new <span className="ml-1 h-3 w-3"><span className="relative -top-px">›</span></span></Link>
              </Button>
            </div>
          </div>

          <nav aria-label="Filter creations" className="mb-7 flex flex-wrap gap-2">
            {[
              { label: "All", value: null },
              { label: "Images", value: "image" },
              { label: "Videos", value: "video" },
            ].map(({ label, value }) => (
              <Button key={label} variant={value === type ? "accent" : "outline"} size="sm" asChild>
                <Link href={value ? `/creations?type=${value}` : "/creations"}
                  aria-current={value === type ? "page" : undefined} scroll={false}>{label}</Link>
              </Button>
            ))}
          </nav>
          {generations.length === 0 ? (
            <Card className="text-center py-20">
              <CardContent>
                <Clock className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-sm font-semibold text-foreground">{type ? `No ${type}s yet` : "No creations yet"}</h3>
                <p className="text-sm text-muted-foreground">Your generated images and videos will appear here.</p>
                <div className="mt-6 flex justify-center">
                  <Button variant="accent" asChild>
                    <Link href="/generate">Create your first generation</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {generations.map((g) => (
                <CreationCard key={g.id} generation={g} />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
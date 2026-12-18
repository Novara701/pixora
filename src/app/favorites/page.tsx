import { getSession } from "@/lib/auth";
import { repo } from "@/lib/db";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CreationCard } from "@/components/creation-card";
import { Heart } from "lucide-react";
import { redirect } from "next/navigation";

export default async function FavoritesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = session.user;

  const generations = await repo.generations.findBy((g) => g.userId === user.id && g.isFavorite);

  return (
    <div className="flex flex-col min-h-full">
      <div>
        <main className="editorial-shell py-10">
          <div className="mb-8">
            <h1 className="text-2xl font-display font-bold text-foreground">Favorites</h1>
            <p className="text-sm text-muted-foreground">
              Your bookmarked creations.
            </p>
          </div>

          {generations.length === 0 ? (
            <Card className="text-center py-20">
              <CardContent>
                <Heart className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-sm font-semibold text-foreground">No favorites yet</h3>
                <p className="text-sm text-muted-foreground">Favorite creations from your gallery will appear here.</p>
                <div className="mt-6 flex justify-center">
                  <Button variant="accent" asChild>
                    <Link href="/generate">Create your first generation</Link>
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

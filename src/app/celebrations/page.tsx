import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Celebration Categories",
  description:
    "Hourly venue bookings for birthdays, anniversaries, family gatherings, friends meetups, private parties, and business meetings.",
};

export const dynamic = "force-dynamic";

export default async function CelebrationsPage() {
  const { categories } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-12">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Celebration Categories
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Spaces Tailored to Every Occasion
          </h1>
          <p className="text-base text-muted-foreground">
            Select an occasion below to reserve your preferred hours and customize optional setup
            services.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="rounded-lg border border-border bg-card overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-secondary">
                <SafeVenueImage
                  src={cat.cover_image_url}
                  alt={cat.name}
                  fallbackTitle={cat.name}
                  className="h-full w-full"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Recommended group size · {cat.ideal_guest_count}
                  </p>
                  <h2 className="font-display text-3xl font-semibold text-foreground">
                    {cat.name}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">{cat.description}</p>
                </div>
                <Button asChild className="w-fit">
                  <Link href={`/book?category=${encodeURIComponent(cat.id)}`}>
                    Book for {cat.name}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

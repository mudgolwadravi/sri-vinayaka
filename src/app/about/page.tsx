import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover the private celebration space, capacity, and included facilities at Sri Vinayaka All Celebrations.",
};

export const dynamic = "force-dynamic";

export default async function AboutPage() {
  const { settings, venue } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-16">
        <div className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-medium tracking-wider uppercase text-accent">
              About {settings.business_name}
            </p>
            <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
              Designed for Intimate, Unhurried Celebrations
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed">
              {settings.homepage_about_excerpt}
            </p>
            <p className="text-sm text-muted-foreground leading-relaxed">{venue.description}</p>
            <div className="grid grid-cols-2 gap-6 border-t border-border pt-6">
              <div>
                <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {venue.capacity} Guests
                </p>
                <p className="text-xs text-muted-foreground">Maximum Capacity</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
                  {venue.area_sqft.toLocaleString("en-IN")} sq.ft
                </p>
                <p className="text-xs text-muted-foreground">Private Hall Area</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-lg overflow-hidden border border-border bg-secondary">
              <SafeVenueImage
                src="/images/venue-hero-banquet.jpg"
                alt={settings.business_name}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>

        <section className="border-t border-border pt-12 space-y-6">
          <h2 className="font-display text-3xl font-semibold text-foreground">
            Venue Facilities & Amenities
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {venue.facilities.map((facility) => (
              <div
                key={facility}
                className="rounded-lg border border-border bg-card p-5 flex items-center gap-3"
              >
                <Check className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-medium text-foreground">{facility}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-border bg-secondary/40 p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="font-display text-2xl font-semibold text-foreground">
              Planning an upcoming event?
            </h3>
            <p className="text-sm text-muted-foreground">
              Explore open time slots and reserve your preferred celebration window.
            </p>
          </div>
          <Button asChild>
            <Link href="/book">
              Book Now <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </section>
      </div>
    </PublicShell>
  );
}

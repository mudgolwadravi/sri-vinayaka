import type { Metadata } from "next";
import Link from "next/link";
import { Check, ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Packages & Add-on Services",
  description:
    "Explore hourly venue rates, celebration packages, and optional decoration or audio add-on services.",
};

export const dynamic = "force-dynamic";

export default async function PackagesPage() {
  const { packages, packageServices, settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-16">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Pricing & Packages
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Transparent Hourly Rates & Packages
          </h1>
          <p className="text-base text-muted-foreground">
            Standard weekday rate: ₹{settings.default_hourly_rate.toLocaleString("en-IN")}/hr ·
            Weekend rate: ₹{settings.weekend_hourly_rate.toLocaleString("en-IN")}/hr. Or choose a
            curated package below.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              className="rounded-lg border border-border bg-card overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] bg-secondary overflow-hidden">
                <SafeVenueImage
                  src={pkg.cover_image_url}
                  alt={pkg.name}
                  fallbackTitle={pkg.name}
                  className="h-full w-full"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                <div className="space-y-3">
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {pkg.duration_hours} Hours · Max {pkg.max_guests} guests
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-foreground">
                    {pkg.name}
                  </h2>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-primary">
                    ₹{pkg.base_price.toLocaleString("en-IN")}
                  </p>
                  <p className="text-sm text-muted-foreground">{pkg.description}</p>
                  <ul className="space-y-2 pt-2 text-sm">
                    {pkg.highlights.map((item) => (
                      <li key={item} className="flex items-center gap-2">
                        <Check className="h-4 w-4 text-primary shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button asChild className="w-full">
                  <Link href={`/book?package=${encodeURIComponent(pkg.id)}`}>
                    Book This Package
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>

        <section className="border-t border-border pt-12 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-semibold text-foreground">
              Optional Add-on Services
            </h2>
            <p className="text-sm text-muted-foreground">
              Select any add-ons directly during your online booking checkout.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {packageServices.map((srv) => (
              <div key={srv.id} className="rounded-lg border border-border bg-card p-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{srv.name}</h3>
                  <span className="font-mono text-sm font-semibold tabular-nums text-primary">
                    ₹{srv.price.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">{srv.description}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </PublicShell>
  );
}

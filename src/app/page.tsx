import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Check,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  Star,
} from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";
import { buildLocalBusinessJsonLd } from "@/lib/seo";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { settings, venue, categories, packages, images, reviews } = await getPublicCatalog();
  const heroImage = images[0]?.image_url || "/images/venue-hero-banquet.jpg";
  const featuredGallery = images.slice(0, 4);
  const jsonLd = buildLocalBusinessJsonLd(settings, venue);
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, "general", {
    businessName: settings.business_name,
  });

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* 1. Hero Section */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-6xl px-6 py-12 md:py-20 grid gap-10 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium tracking-wider uppercase text-accent">
              Hourly Private Event Venue
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold tracking-tight text-foreground leading-[1.08]">
              {settings.homepage_hero_title}
            </h1>
            <p className="text-base text-muted-foreground leading-relaxed max-w-xl">
              {settings.homepage_hero_subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Button asChild size="lg">
                <Link href="/book">
                  Check Availability & Book
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/availability">
                  <CalendarDays className="mr-2 h-4 w-4" />
                  View Calendar
                </Link>
              </Button>
            </div>
            <div className="pt-4 grid grid-cols-3 gap-6 border-t border-border text-sm">
              <div>
                <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {venue.capacity} Guests
                </p>
                <p className="text-xs text-muted-foreground">Seating capacity</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  {settings.min_duration_hours}–{settings.max_duration_hours} hrs
                </p>
                <p className="text-xs text-muted-foreground">Flexible booking</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold tabular-nums text-foreground">
                  ₹{settings.default_hourly_rate.toLocaleString("en-IN")}/hr
                </p>
                <p className="text-xs text-muted-foreground">Hourly venue rate</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] lg:min-h-[460px] rounded-lg overflow-hidden border border-border bg-secondary">
              <SafeVenueImage
                src={heroImage}
                alt={`${settings.business_name} main hall interior`}
                fallbackTitle={settings.business_name}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Celebration Categories */}
      <section className="border-b border-border bg-secondary/25">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium tracking-wider uppercase text-accent">
                Occasions We Host
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
                Every Milestone, Reserved Exclusively for You
              </h2>
            </div>
            <Link
              href="/celebrations"
              className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              Explore all categories
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat, idx) => (
              <Link
                key={cat.id}
                href={`/book?category=${encodeURIComponent(cat.id)}`}
                className="group rounded-lg border border-border bg-card overflow-hidden transition-colors hover:border-primary flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                  <SafeVenueImage
                    src={cat.cover_image_url}
                    alt={cat.name}
                    fallbackTitle={cat.name}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <p className="text-xs text-muted-foreground">
                      0{idx + 1}. · {cat.ideal_guest_count}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-foreground">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {cat.summary}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-primary inline-flex items-center gap-1">
                    Book this occasion <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Business Introduction & Facilities */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 grid gap-12 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-lg overflow-hidden border border-border bg-secondary">
              <SafeVenueImage
                src="/images/venue-stage-interior.jpg"
                alt="Venue stage and flexible floor layout"
                fallbackTitle={venue.name}
                className="h-full w-full"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wider uppercase text-accent">
                About the Venue
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
                {venue.name}
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {settings.homepage_about_excerpt}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {venue.facilities.map((facility) => (
                <div
                  key={facility}
                  className="flex items-center gap-2.5 text-sm text-foreground border-b border-border/60 pb-2"
                >
                  <Check className="h-4 w-4 text-primary shrink-0" />
                  <span>{facility}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button asChild variant="outline">
                <Link href="/about">Learn More About Us</Link>
              </Button>
              <Button asChild>
                <Link href="/packages">View Packages</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Featured Packages */}
      {packages.length > 0 && (
        <section className="border-b border-border bg-secondary/25">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 space-y-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-medium tracking-wider uppercase text-accent">
                  Curated Options
                </p>
                <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
                  Celebration Packages
                </h2>
              </div>
              <Link
                href="/packages"
                className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5"
              >
                Compare all packages <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-lg border border-border bg-card p-6 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-3">
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {pkg.duration_hours} Hours · Up to {pkg.max_guests} guests
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-foreground">
                      {pkg.name}
                    </h3>
                    <p className="font-mono text-2xl font-semibold tabular-nums text-primary">
                      ₹{pkg.base_price.toLocaleString("en-IN")}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">{pkg.summary}</p>
                    <ul className="space-y-1.5 pt-2 text-xs text-foreground">
                      {pkg.highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button asChild className="w-full">
                    <Link href={`/book?package=${encodeURIComponent(pkg.id)}`}>
                      Select Package
                    </Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Venue Photography Gallery Strip */}
      <section className="border-b border-border bg-background">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium tracking-wider uppercase text-accent">
                Venue Showcase
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
                Inside {settings.business_name}
              </h2>
            </div>
            <Link
              href="/gallery"
              className="text-sm font-medium text-primary hover:underline inline-flex items-center gap-1.5"
            >
              Open full gallery <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {featuredGallery.map((img) => (
              <Link
                key={img.id}
                href="/gallery"
                className="group rounded-lg border border-border overflow-hidden bg-card"
              >
                <div className="aspect-[4/3] overflow-hidden bg-secondary">
                  <SafeVenueImage
                    src={img.image_url}
                    alt={img.alt_text || img.title}
                    fallbackTitle={img.title}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-3.5">
                  <p className="text-sm font-medium text-foreground truncate">{img.title}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Guest Testimonials */}
      {reviews.length > 0 && (
        <section className="border-b border-border bg-secondary/25">
          <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-medium tracking-wider uppercase text-accent">
                Guest Stories
              </p>
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-foreground">
                Memorable Gatherings Hosted Here
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-lg border border-border bg-card p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-accent" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-foreground leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <div className="border-t border-border pt-3 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{rev.author_name}</span>
                    {rev.occasion && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{rev.occasion}</span>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. Booking CTA, Instagram & Contact */}
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-6xl px-6 py-16 md:py-20 grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-3xl md:text-4xl font-semibold">
              Reserve Your Date & Time Slot Online
            </h2>
            <p className="text-sm md:text-base text-primary-foreground/85 max-w-2xl leading-relaxed">
              Check live slot availability, customize your duration, and confirm your celebration
              with Pay at Venue or Manual UPI.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button asChild size="lg" variant="secondary">
                <Link href="/book">
                  Book Your Celebration
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              {settings.instagram_url && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                >
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer">
                    <Instagram className="mr-2 h-4 w-4" />
                    Follow on Instagram
                  </a>
                </Button>
              )}
              {whatsappUrl && (
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10"
                >
                  <a href={whatsappUrl} target="_blank" rel="noreferrer">
                    <MessageCircle className="mr-2 h-4 w-4" />
                    WhatsApp Inquiry
                  </a>
                </Button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-lg border border-primary-foreground/20 bg-primary-foreground/5 p-6 space-y-3 text-sm">
            <h3 className="font-display text-2xl font-semibold">Venue Information</h3>
            <p className="flex items-start gap-2.5 text-primary-foreground/85">
              <MapPin className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            {settings.phone && (
              <p className="flex items-center gap-2.5 text-primary-foreground/85 tabular-nums">
                <Phone className="h-4 w-4 shrink-0" />
                <span>{settings.phone}</span>
              </p>
            )}
            <p className="text-xs text-primary-foreground/75 pt-1">
              Need help planning? Visit our{" "}
              <Link href="/contact" className="underline">
                Contact page
              </Link>{" "}
              or{" "}
              <Link href="/faqs" className="underline">
                FAQs
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

import Link from "next/link";
import { CalendarDays, ShieldCheck, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <Link
            href="/"
            className="font-display text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap shrink-0"
          >
            Sri Vinayaka All Celebrations
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a
              href="https://www.instagram.com/sri_vinayaka_all_celebrations_/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-foreground transition-colors whitespace-nowrap shrink-0"
            >
              Instagram
            </a>
          </nav>
          <div className="shrink-0">
            <Button asChild size="sm" className="whitespace-nowrap shrink-0">
              <Link href="/api/health">System Check</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-16 md:py-24">
        <div className="max-w-3xl space-y-6">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Phase 1 Foundation Ready
          </p>
          <h1 className="font-display text-4xl md:text-6xl font-semibold tracking-tight text-foreground leading-[1.08]">
            Private Celebration Venue & Hourly Booking Platform
          </h1>
          <p className="text-base md:text-lg text-muted-foreground leading-relaxed max-w-2xl">
            Next.js App Router, Tailwind CSS, shadcn/ui, and Vercel deployment configuration
            are initialized for Sri Vinayaka All Celebrations. Next phases will provision the
            Supabase database schema, double-booking prevention engine, customer storefront,
            and protected admin dashboard.
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Button asChild>
              <a
                href="https://www.instagram.com/sri_vinayaka_all_celebrations_/"
                target="_blank"
                rel="noreferrer"
              >
                Visit Instagram
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>
            </Button>
          </div>
        </div>

        <section className="mt-16 grid gap-6 md:grid-cols-3 border-t border-border pt-12">
          <div className="space-y-2">
            <CalendarDays className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Hourly Slot Architecture</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Designed for birthdays, anniversaries, family gatherings, private parties, and
              business meetings with configurable durations.
            </p>
          </div>
          <div className="space-y-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Concurrency Protection</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Built for Supabase PostgreSQL exclusion constraints, transactional locking, and
              10-minute temporary holds.
            </p>
          </div>
          <div className="space-y-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold text-foreground">Free-Tier First</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Configured for Vercel Hobby hosting, Supabase Free Tier, Pay at Venue, and manual
              UPI verification without mandatory paid gateways.
            </p>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>Sri Vinayaka All Celebrations</span>
          <span>Documentation: SERVICE_SETUP.md · DEPLOYMENT.md · ADMIN_GUIDE.md</span>
        </div>
      </footer>
    </div>
  );
}

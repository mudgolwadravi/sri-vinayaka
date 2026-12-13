"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  businessName: string;
}

const navLinks = [
  { href: "/celebrations", label: "Celebrations" },
  { href: "/packages", label: "Packages" },
  { href: "/gallery", label: "Gallery" },
  { href: "/availability", label: "Availability" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader({ businessName }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        <Link
          href="/"
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground whitespace-nowrap shrink-0"
        >
          {businessName}
        </Link>

        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-muted-foreground">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "whitespace-nowrap shrink-0 transition-colors hover:text-foreground",
                  active && "text-foreground underline underline-offset-8 decoration-primary"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <Button asChild size="sm" className="hidden sm:inline-flex whitespace-nowrap shrink-0">
            <Link href="/book">Book Now</Link>
          </Button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground hover:bg-secondary transition-colors"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-border bg-background px-6 py-4 space-y-3">
          <div className="flex flex-col space-y-2.5 text-sm font-medium">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-foreground hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/about"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-muted-foreground hover:text-foreground"
            >
              About Us
            </Link>
            <Link
              href="/my-bookings"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-muted-foreground hover:text-foreground"
            >
              My Bookings
            </Link>
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-muted-foreground hover:text-foreground"
            >
              Sign In
            </Link>
          </div>
          <div className="pt-2">
            <Button asChild className="w-full">
              <Link href="/book" onClick={() => setMobileOpen(false)}>
                Book Now
              </Link>
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}

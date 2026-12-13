import Link from "next/link";
import { Instagram, MapPin, Phone, Mail, MessageCircle } from "lucide-react";
import type { BusinessSettingsRecord } from "@/types/database";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface SiteFooterProps {
  settings: BusinessSettingsRecord;
}

export function SiteFooter({ settings }: SiteFooterProps) {
  const whatsappUrl = buildWhatsAppUrl(settings.whatsapp_number, "general", {
    businessName: settings.business_name,
  });

  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <Link href="/" className="font-display text-2xl font-semibold text-foreground block">
              {settings.business_name}
            </Link>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {settings.homepage_about_excerpt}
            </p>
            {settings.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline pt-1"
              >
                <Instagram className="h-4 w-4" />
                <span>@sri_vinayaka_all_celebrations_</span>
              </a>
            )}
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Explore</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/about" className="hover:text-foreground">About Us</Link></li>
              <li><Link href="/celebrations" className="hover:text-foreground">Celebration Categories</Link></li>
              <li><Link href="/packages" className="hover:text-foreground">Packages & Add-ons</Link></li>
              <li><Link href="/gallery" className="hover:text-foreground">Venue Gallery</Link></li>
              <li><Link href="/availability" className="hover:text-foreground">Availability Calendar</Link></li>
              <li><Link href="/book" className="hover:text-foreground">Book Now</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Guest Account & Policies</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><Link href="/my-bookings" className="hover:text-foreground">My Bookings</Link></li>
              <li><Link href="/login" className="hover:text-foreground">Customer Login</Link></li>
              <li><Link href="/register" className="hover:text-foreground">Register</Link></li>
              <li><Link href="/faqs" className="hover:text-foreground">FAQs</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-foreground">Terms & Conditions</Link></li>
              <li><Link href="/cancellation-policy" className="hover:text-foreground">Cancellation Policy</Link></li>
              <li><Link href="/admin" className="hover:text-foreground">Admin Console</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Venue Contact</h3>
            <div className="space-y-2.5 text-sm text-muted-foreground">
              {settings.address && (
                <p className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                  <span>{settings.address}</span>
                </p>
              )}
              {settings.phone && (
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  <a href={`tel:${settings.phone}`} className="hover:text-foreground">
                    {settings.phone}
                  </a>
                </p>
              )}
              {settings.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0 text-primary" />
                  <a href={`mailto:${settings.email}`} className="hover:text-foreground">
                    {settings.email}
                  </a>
                </p>
              )}
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline pt-1"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Chat on WhatsApp</span>
                </a>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Set WhatsApp & contact numbers in Admin Settings.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>
            © {new Date().getFullYear()} {settings.business_name}. All rights reserved.
          </span>
          <span>Hourly Private Celebration Venue · Online Slot Booking</span>
        </div>
      </div>
    </footer>
  );
}

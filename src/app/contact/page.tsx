import type { Metadata } from "next";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { PublicShell } from "@/components/layout/PublicShell";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";
import { buildWhatsAppUrl, type WhatsAppInquiryType } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Reach Sri Vinayaka All Celebrations via WhatsApp, phone, email, or Instagram for bookings and venue tours.",
};

export const dynamic = "force-dynamic";

const inquiryTemplates: { type: WhatsAppInquiryType; title: string; subtitle: string }[] = [
  {
    type: "general",
    title: "General Inquiries",
    subtitle: "Ask about venue capacity, layouts, and custom decor options.",
  },
  {
    type: "booking",
    title: "Booking Questions",
    subtitle: "Check special timing requests, duration extensions, or add-ons.",
  },
  {
    type: "cancellation",
    title: "Cancellation & Rescheduling",
    subtitle: "Request a date change or cancellation assistance.",
  },
  {
    type: "support",
    title: "Payment & Support",
    subtitle: "Follow up on UPI payment verification or event-day coordination.",
  },
];

export default async function ContactPage() {
  const { settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-12">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Get in Touch
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Contact {settings.business_name}
          </h1>
          <p className="text-base text-muted-foreground">
            Connect directly with our team for walkthroughs, custom setups, or booking assistance.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 rounded-lg border border-border bg-card p-6 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              Venue Contact Details
            </h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-primary shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-foreground">Address</p>
                  <p className="text-muted-foreground mt-0.5">{settings.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-primary shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-foreground">Phone</p>
                  <p className="text-muted-foreground mt-0.5 tabular-nums">
                    {settings.phone || "Add your venue phone number in Admin Settings"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-primary shrink-0 mt-1" />
                <div>
                  <p className="font-medium text-foreground">Email</p>
                  <p className="text-muted-foreground mt-0.5">
                    {settings.email || "Add your venue email in Admin Settings"}
                  </p>
                </div>
              </div>
              {settings.instagram_url && (
                <div className="flex items-start gap-3">
                  <Instagram className="h-4 w-4 text-primary shrink-0 mt-1" />
                  <div>
                    <p className="font-medium text-foreground">Instagram</p>
                    <a
                      href={settings.instagram_url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-primary hover:underline mt-0.5 block"
                    >
                      @sri_vinayaka_all_celebrations_
                    </a>
                  </div>
                </div>
              )}
            </div>

            {settings.google_maps_url && (
              <Button asChild variant="outline" className="w-full">
                <a href={settings.google_maps_url} target="_blank" rel="noreferrer">
                  Open Location in Google Maps
                </a>
              </Button>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              WhatsApp Quick Templates
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {inquiryTemplates.map((tpl) => {
                const url = buildWhatsAppUrl(settings.whatsapp_number, tpl.type, {
                  businessName: settings.business_name,
                });
                return (
                  <div
                    key={tpl.type}
                    className="rounded-lg border border-border bg-card p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-foreground">{tpl.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {tpl.subtitle}
                      </p>
                    </div>
                    {url ? (
                      <Button asChild size="sm" variant="outline" className="w-full">
                        <a href={url} target="_blank" rel="noreferrer">
                          <MessageCircle className="mr-2 h-3.5 w-3.5" />
                          Start WhatsApp Chat
                        </a>
                      </Button>
                    ) : (
                      <Button size="sm" variant="outline" disabled className="w-full">
                        Set WhatsApp in Admin
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

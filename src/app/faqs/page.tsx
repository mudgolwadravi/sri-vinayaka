import type { Metadata } from "next";
import Link from "next/link";
import { PublicShell } from "@/components/layout/PublicShell";
import { Button } from "@/components/ui/button";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Frequently Asked Questions",
  description:
    "Answers to common questions about hourly celebration venue bookings, payments, capacity, and policies.",
};

export const dynamic = "force-dynamic";

export default async function FaqsPage() {
  const { settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-14 md:py-20 space-y-10">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">Help Center</p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Frequently Asked Questions
          </h1>
          <p className="text-base text-muted-foreground">
            Everything you need to know before booking {settings.business_name}.
          </p>
        </div>

        <div className="divide-y divide-border rounded-lg border border-border bg-card">
          {settings.faqs.map((faq, idx) => (
            <div key={idx} className="p-6 space-y-2">
              <h2 className="text-base font-semibold text-foreground">{faq.question}</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-secondary/40 p-6">
          <p className="text-sm text-foreground">Still have a question about a specific event?</p>
          <div className="flex gap-3">
            <Button asChild variant="outline">
              <Link href="/contact">Contact Us</Link>
            </Button>
            <Button asChild>
              <Link href="/book">Book Now</Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

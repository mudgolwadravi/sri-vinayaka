import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms and conditions for hourly venue bookings at Sri Vinayaka All Celebrations.",
};

export const dynamic = "force-dynamic";

export default async function TermsPage() {
  const { settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-14 md:py-20 space-y-6">
        <p className="text-xs font-medium tracking-wider uppercase text-accent">Legal</p>
        <h1 className="font-display text-4xl font-semibold text-foreground">
          Terms and Conditions
        </h1>
        <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
          {settings.terms_and_conditions}
        </div>
      </div>
    </PublicShell>
  );
}

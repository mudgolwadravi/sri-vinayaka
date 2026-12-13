import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Cancellation Policy",
  description:
    "Cancellation and rescheduling guidelines for bookings at Sri Vinayaka All Celebrations.",
};

export const dynamic = "force-dynamic";

export default async function CancellationPolicyPage() {
  const { settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-14 md:py-20 space-y-6">
        <p className="text-xs font-medium tracking-wider uppercase text-accent">Legal</p>
        <h1 className="font-display text-4xl font-semibold text-foreground">
          Cancellation Policy
        </h1>
        <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
          {settings.cancellation_policy}
        </div>
      </div>
    </PublicShell>
  );
}

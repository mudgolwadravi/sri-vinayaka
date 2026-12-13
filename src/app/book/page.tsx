import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { BookingWizardClient } from "@/components/booking/BookingWizardClient";
import { getPublicCatalog } from "@/lib/data/repository";
import { getSessionContext } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Book Now",
  description:
    "Reserve your private celebration time slot online with live conflict protection and Pay at Venue or Manual UPI options.",
};

export const dynamic = "force-dynamic";

export default async function BookNowPage({
  searchParams,
}: {
  searchParams: Promise<{
    date?: string;
    startTime?: string;
    duration?: string;
    category?: string;
    package?: string;
  }>;
}) {
  const sp = await searchParams;
  const [catalog, session] = await Promise.all([getPublicCatalog(), getSessionContext()]);

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-12 md:py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Online Reservation
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Book {catalog.settings.business_name}
          </h1>
          <p className="text-base text-muted-foreground">
            Select your occasion, date, duration, and available time slot. Slots lock exclusively
            for 10 minutes while you complete checkout.
          </p>
        </div>

        <BookingWizardClient
          venue={catalog.venue}
          settings={catalog.settings}
          operatingHours={catalog.operatingHours}
          categories={catalog.categories}
          packages={catalog.packages}
          packageServices={catalog.packageServices}
          initialDate={sp.date}
          initialStartTime={sp.startTime}
          initialDuration={sp.duration ? Number(sp.duration) : undefined}
          initialCategoryId={sp.category}
          initialPackageId={sp.package}
          userEmail={session.email}
          userName={session.fullName}
        />
      </div>
    </PublicShell>
  );
}

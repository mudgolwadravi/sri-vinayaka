import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { AvailabilityCalendarClient } from "@/components/booking/AvailabilityCalendarClient";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Availability Calendar",
  description:
    "Check live hourly venue availability, reserved holds, and open time slots at Sri Vinayaka All Celebrations.",
};

export const dynamic = "force-dynamic";

export default async function AvailabilityPage() {
  const { settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Live Schedule
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Venue Availability Calendar
          </h1>
          <p className="text-base text-muted-foreground">
            Inspect available, booked, temporarily reserved, and blocked intervals for any date and
            event duration.
          </p>
        </div>

        <AvailabilityCalendarClient
          minDuration={settings.min_duration_hours}
          maxDuration={settings.max_duration_hours}
          bufferMinutes={settings.buffer_minutes}
        />
      </div>
    </PublicShell>
  );
}

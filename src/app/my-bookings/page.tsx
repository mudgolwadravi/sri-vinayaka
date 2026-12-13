import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { MyBookingsClient } from "@/components/booking/MyBookingsClient";
import { getSessionContext } from "@/lib/auth/guards";
import { listCustomerBookings } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "My Bookings",
  description:
    "View your celebration bookings, payment verification progress, and in-app status notifications.",
};

export const dynamic = "force-dynamic";

export default async function MyBookingsPage() {
  const session = await getSessionContext();
  const data = await listCustomerBookings({
    customerId: session.mode === "supabase" ? session.userId : null,
    email: session.email,
  });

  return (
    <PublicShell>
      <div className="mx-auto max-w-5xl px-6 py-14 md:py-20 space-y-8">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Guest Portal
          </p>
          <h1 className="font-display text-4xl font-semibold text-foreground">My Bookings</h1>
          <p className="text-sm text-muted-foreground">
            Track reservation confirmations, submit manual UPI transaction IDs, or request changes.
          </p>
        </div>

        <MyBookingsClient
          initialBookings={data.bookings}
          initialNotifications={data.notifications}
          authenticatedEmail={session.email}
        />
      </div>
    </PublicShell>
  );
}

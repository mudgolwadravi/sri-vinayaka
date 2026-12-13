import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicShell } from "@/components/layout/PublicShell";
import { BookingDetailClient } from "@/components/booking/BookingDetailClient";
import { getBookingById, getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Booking Details",
};

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ booking, payments }, { settings }] = await Promise.all([
    getBookingById(id),
    getPublicCatalog(),
  ]);

  if (!booking) {
    notFound();
  }

  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-14 md:py-20 space-y-6">
        <Link href="/my-bookings" className="text-xs font-medium text-primary hover:underline">
          ← Back to My Bookings
        </Link>
        <h1 className="font-display text-4xl font-semibold text-foreground">Booking Details</h1>
        <BookingDetailClient
          initialBooking={booking}
          initialPayments={payments}
          settings={settings}
        />
      </div>
    </PublicShell>
  );
}

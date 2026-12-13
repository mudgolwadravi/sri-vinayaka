import { getAdminOverviewData } from "@/lib/data/repository";
import { AdminBookingsClient } from "@/components/admin/AdminBookingsClient";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const data = await getAdminOverviewData();
  return (
    <AdminBookingsClient
      initialBookings={data.bookings}
      initialPayments={data.payments}
      categories={data.categories}
      venueId={data.venue.id}
    />
  );
}

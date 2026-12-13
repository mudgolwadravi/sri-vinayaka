import { getAdminOverviewData } from "@/lib/data/repository";
import { AdminAvailabilityClient } from "@/components/admin/AdminAvailabilityClient";

export const dynamic = "force-dynamic";

export default async function AdminAvailabilityPage() {
  const data = await getAdminOverviewData();
  return (
    <AdminAvailabilityClient
      initialHours={data.operatingHours}
      initialBlocked={data.blockedSlots}
      settings={data.settings}
      venueId={data.venue.id}
    />
  );
}

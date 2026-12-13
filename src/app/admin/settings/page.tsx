import { getAdminOverviewData } from "@/lib/data/repository";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const data = await getAdminOverviewData();
  return <AdminSettingsClient initialSettings={data.settings} />;
}

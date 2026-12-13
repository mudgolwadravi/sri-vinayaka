import { getAdminOverviewData } from "@/lib/data/repository";
import { AdminPricingClient } from "@/components/admin/AdminPricingClient";

export const dynamic = "force-dynamic";

export default async function AdminPricingPage() {
  const data = await getAdminOverviewData();
  return <AdminPricingClient settings={data.settings} initialCoupons={data.coupons} />;
}

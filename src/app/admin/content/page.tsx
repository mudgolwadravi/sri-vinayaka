import { getAdminOverviewData } from "@/lib/data/repository";
import { AdminContentClient } from "@/components/admin/AdminContentClient";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const data = await getAdminOverviewData();
  return (
    <AdminContentClient
      initialImages={data.images}
      initialPackages={data.packages}
      initialReviews={data.reviews}
      settings={data.settings}
    />
  );
}

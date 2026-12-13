import * as React from "react";
import { getSessionContext, hasPreviewAdminPasscodeConfigured } from "@/lib/auth/guards";
import { getPublicCatalog } from "@/lib/data/repository";
import { AdminShell } from "@/components/admin/AdminShell";
import { PreviewAdminGate } from "@/components/admin/PreviewAdminGate";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, catalog] = await Promise.all([getSessionContext(), getPublicCatalog()]);

  if (!session.isAdmin) {
    return (
      <PreviewAdminGate
        mode={session.mode}
        passcodeConfigured={hasPreviewAdminPasscodeConfigured()}
      />
    );
  }

  return (
    <AdminShell
      businessName={catalog.settings.business_name}
      adminEmail={session.email}
      mode={session.mode}
    >
      {children}
    </AdminShell>
  );
}

import * as React from "react";
import { getPublicCatalog } from "@/lib/data/repository";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { WhatsAppFloatingButton } from "./WhatsAppFloatingButton";

export async function PublicShell({ children }: { children: React.ReactNode }) {
  const { settings } = await getPublicCatalog();

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SiteHeader businessName={settings.business_name} />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} />
      <WhatsAppFloatingButton
        whatsappNumber={settings.whatsapp_number}
        businessName={settings.business_name}
      />
    </div>
  );
}

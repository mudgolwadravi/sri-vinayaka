import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface WhatsAppFloatingButtonProps {
  whatsappNumber: string;
  businessName: string;
}

export function WhatsAppFloatingButton({
  whatsappNumber,
  businessName,
}: WhatsAppFloatingButtonProps) {
  const url = buildWhatsAppUrl(whatsappNumber, "general", { businessName });
  if (!url) return null;

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label="Contact us on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground shadow-md transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <MessageCircle className="h-4 w-4 shrink-0" />
      <span className="whitespace-nowrap">WhatsApp</span>
    </a>
  );
}

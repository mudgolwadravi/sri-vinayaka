export type WhatsAppInquiryType = "general" | "booking" | "cancellation" | "support";

export function normalizeWhatsAppDigits(raw: string): string {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return "";
  // If 10-digit Indian number without country code, prefix 91
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildWhatsAppMessage(
  type: WhatsAppInquiryType,
  context?: {
    businessName?: string;
    bookingCode?: string;
    eventDate?: string;
    occasion?: string;
  }
): string {
  const brand = context?.businessName || "Sri Vinayaka All Celebrations";
  switch (type) {
    case "booking":
      return context?.bookingCode
        ? `Hello ${brand}, I have a question regarding my booking ${context.bookingCode}${context.eventDate ? ` on ${context.eventDate}` : ""}.`
        : `Hello ${brand}, I would like to inquire about booking your venue${context?.occasion ? ` for a ${context.occasion}` : ""}${context?.eventDate ? ` on ${context.eventDate}` : ""}.`;
    case "cancellation":
      return `Hello ${brand}, I would like to request a cancellation or reschedule${context?.bookingCode ? ` for booking ${context.bookingCode}` : ""}. Please assist me.`;
    case "support":
      return `Hello ${brand}, I need assistance with payment verification or event arrangements${context?.bookingCode ? ` (Booking ${context.bookingCode})` : ""}.`;
    case "general":
    default:
      return `Hello ${brand}, I would like to know more about venue availability and celebration packages.`;
  }
}

export function buildWhatsAppUrl(
  whatsappNumber: string,
  type: WhatsAppInquiryType,
  context?: {
    businessName?: string;
    bookingCode?: string;
    eventDate?: string;
    occasion?: string;
  }
): string | null {
  const digits = normalizeWhatsAppDigits(whatsappNumber);
  if (!digits) return null;
  const text = encodeURIComponent(buildWhatsAppMessage(type, context));
  return `https://wa.me/${digits}?text=${text}`;
}

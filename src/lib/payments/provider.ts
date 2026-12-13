import type { PaymentMethod, PaymentRecordStatus } from "@/types/database";

export interface PaymentInitRequest {
  bookingCode: string;
  amount: number;
  currency?: string;
  upiId?: string;
  payeeName?: string;
  transactionId?: string;
}

export interface PaymentInitResult {
  provider: PaymentMethod;
  status: PaymentRecordStatus;
  paymentReference: string;
  upiDeepLink?: string;
  instructions: string;
}

export interface PaymentProvider {
  readonly method: PaymentMethod;
  initiate(req: PaymentInitRequest): Promise<PaymentInitResult>;
}

export class PayAtVenueProvider implements PaymentProvider {
  readonly method = "pay_at_venue" as const;

  async initiate(req: PaymentInitRequest): Promise<PaymentInitResult> {
    return {
      provider: this.method,
      status: "pending",
      paymentReference: req.bookingCode,
      instructions:
        "Pay directly at the venue before your celebration begins. Our team will contact you to confirm your slot.",
    };
  }
}

export class ManualUpiProvider implements PaymentProvider {
  readonly method = "upi_manual" as const;

  async initiate(req: PaymentInitRequest): Promise<PaymentInitResult> {
    const upiId = req.upiId?.trim() || "";
    const payee = encodeURIComponent(req.payeeName || "Sri Vinayaka All Celebrations");
    const note = encodeURIComponent(`Booking ${req.bookingCode}`);
    const upiDeepLink = upiId
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${payee}&am=${req.amount.toFixed(2)}&cu=${req.currency || "INR"}&tn=${note}`
      : undefined;

    return {
      provider: this.method,
      status: "pending_verification",
      paymentReference: req.bookingCode,
      upiDeepLink,
      instructions: upiId
        ? `Transfer ₹${req.amount.toLocaleString("en-IN")} to UPI ID ${upiId} and submit your transaction reference. Status remains Pending Verification until confirmed by the owner.`
        : "UPI ID is not yet configured in Admin Settings. Please pay at venue or contact the venue on WhatsApp.",
    };
  }
}

export class AdminRecordedProvider implements PaymentProvider {
  readonly method = "admin_recorded" as const;

  async initiate(req: PaymentInitRequest): Promise<PaymentInitResult> {
    return {
      provider: this.method,
      status: "verified",
      paymentReference: req.bookingCode,
      instructions: "Recorded manually by venue administrator.",
    };
  }
}

/**
 * Factory allowing Razorpay or Stripe to be plugged in later without rewriting booking logic.
 */
export function getPaymentProvider(method: PaymentMethod): PaymentProvider {
  switch (method) {
    case "upi_manual":
      return new ManualUpiProvider();
    case "admin_recorded":
      return new AdminRecordedProvider();
    case "pay_at_venue":
    default:
      return new PayAtVenueProvider();
  }
}

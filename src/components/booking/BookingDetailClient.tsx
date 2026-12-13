"use client";

import * as React from "react";
import { toast } from "sonner";
import { MessageCircle, Copy, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { BookingRecord, BusinessSettingsRecord, PaymentRecord } from "@/types/database";

interface BookingDetailClientProps {
  initialBooking: BookingRecord;
  initialPayments: PaymentRecord[];
  settings: BusinessSettingsRecord;
}

export function BookingDetailClient({
  initialBooking,
  initialPayments,
  settings,
}: BookingDetailClientProps) {
  const [booking, setBooking] = React.useState(initialBooking);
  const [payments, setPayments] = React.useState(initialPayments);
  const [transactionId, setTransactionId] = React.useState("");
  const [submittingUpi, setSubmittingUpi] = React.useState(false);
  const [cancelling, setCancelling] = React.useState(false);

  const amountDue = Math.max(0, booking.total_amount - booking.paid_amount);
  const suggestedUpiAmount =
    booking.advance_required > 0 && booking.paid_amount === 0
      ? booking.advance_required
      : amountDue;

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingUpi(true);
    try {
      const res = await fetch("/api/payments/upi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          transactionId: transactionId.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Could not submit UPI reference");
        return;
      }
      setBooking(json.booking as BookingRecord);
      setPayments((prev) => [json.payment as PaymentRecord, ...prev]);
      setTransactionId("");
      toast.success("UPI transaction submitted. Status is now Pending Verification.");
    } finally {
      setSubmittingUpi(false);
    }
  };

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          email: booking.customer_email,
          bookingCode: booking.booking_code,
          reason: "Cancelled by customer from booking details page",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Unable to cancel booking");
        return;
      }
      setBooking(json.booking as BookingRecord);
      toast.success("Booking cancelled.");
    } finally {
      setCancelling(false);
    }
  };

  const supportWhatsApp = buildWhatsAppUrl(settings.whatsapp_number, "support", {
    businessName: settings.business_name,
    bookingCode: booking.booking_code,
    eventDate: booking.booking_date,
  });

  const cancelWhatsApp = buildWhatsAppUrl(settings.whatsapp_number, "cancellation", {
    businessName: settings.business_name,
    bookingCode: booking.booking_code,
    eventDate: booking.booking_date,
  });

  return (
    <div className="space-y-8">
      <div className="rounded-lg border border-border bg-card p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{booking.booking_code}</p>
            <h2 className="font-display text-3xl font-semibold text-foreground mt-1">
              {booking.customer_name}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              Status: <strong className="text-foreground capitalize">{booking.status}</strong> ·
              Payment:{" "}
              <strong className="text-foreground capitalize">
                {booking.payment_status.replace(/_/g, " ")}
              </strong>
            </p>
          </div>

          <div className="text-right font-mono tabular-nums">
            <p className="text-xs text-muted-foreground">Total Amount</p>
            <p className="text-2xl font-semibold text-foreground">
              ₹{booking.total_amount.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-muted-foreground">
              Paid: ₹{booking.paid_amount.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <span className="text-xs text-muted-foreground block">Event Date</span>
            <span className="font-medium tabular-nums">{booking.booking_date}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Schedule Window</span>
            <span className="font-medium tabular-nums">
              {new Date(booking.start_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              –{" "}
              {new Date(booking.end_at).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              ({booking.duration_hours}h)
            </span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Guests</span>
            <span className="font-medium tabular-nums">{booking.guest_count}</span>
          </div>
          <div>
            <span className="text-xs text-muted-foreground block">Contact</span>
            <span className="font-medium">
              {booking.customer_phone} · {booking.customer_email}
            </span>
          </div>
        </div>

        {booking.selected_addons.length > 0 && (
          <div className="border-t border-border pt-4 space-y-2 text-sm">
            <p className="font-medium text-foreground">Selected Add-ons</p>
            <ul className="space-y-1 text-muted-foreground text-xs">
              {booking.selected_addons.map((addon) => (
                <li key={addon.service_id} className="flex justify-between">
                  <span>{addon.name}</span>
                  <span className="font-mono tabular-nums">
                    ₹{addon.computed_amount.toLocaleString("en-IN")}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-3 border-t border-border pt-4">
          {supportWhatsApp && (
            <Button asChild size="sm" variant="outline">
              <a href={supportWhatsApp} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                WhatsApp Support
              </a>
            </Button>
          )}
          {cancelWhatsApp && (
            <Button asChild size="sm" variant="outline">
              <a href={cancelWhatsApp} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-1.5 h-3.5 w-3.5" />
                Request Reschedule / Cancel
              </a>
            </Button>
          )}
          {booking.status !== "cancelled" && booking.status !== "completed" && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              disabled={cancelling}
              onClick={() => void handleCancel()}
            >
              <Ban className="mr-1.5 h-3.5 w-3.5" />
              {cancelling ? "Cancelling..." : "Cancel Booking"}
            </Button>
          )}
        </div>
      </div>

      {booking.status !== "cancelled" && amountDue > 0 && (
        <form
          onSubmit={handleUpiSubmit}
          className="rounded-lg border border-border bg-card p-6 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-lg font-semibold text-foreground">
              Submit Manual UPI Payment Reference
            </h3>
            <p className="text-xs text-muted-foreground">
              Payments enter <strong>Pending Verification</strong> until confirmed by the venue
              owner.
            </p>
          </div>

          <div className="rounded-md border border-border bg-secondary/40 p-4 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">UPI ID</p>
              <p className="font-mono font-semibold text-foreground">
                {settings.upi_id || "UPI ID not configured yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1 tabular-nums">
                Suggested payment: ₹{suggestedUpiAmount.toLocaleString("en-IN")}
              </p>
            </div>
            {settings.upi_id && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  void navigator.clipboard.writeText(settings.upi_id);
                  toast.success("UPI ID copied");
                }}
              >
                <Copy className="mr-1.5 h-3.5 w-3.5" />
                Copy UPI
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="detail-utr">Transaction Reference / UTR ID</Label>
            <div className="flex gap-2">
              <Input
                id="detail-utr"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="Enter UTR / Transaction ID"
                required
              />
              <Button type="submit" disabled={submittingUpi}>
                {submittingUpi ? "Submitting..." : "Submit Reference"}
              </Button>
            </div>
          </div>
        </form>
      )}

      {payments.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-6 space-y-3">
          <h3 className="text-base font-semibold text-foreground">Payment Records</h3>
          <div className="divide-y divide-border text-sm">
            {payments.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-medium capitalize text-foreground">
                    {p.provider.replace(/_/g, " ")} · {p.payment_type}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono">
                    Ref: {p.transaction_id || p.payment_reference}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-semibold tabular-nums">
                    ₹{p.amount.toLocaleString("en-IN")}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {p.status.replace(/_/g, " ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

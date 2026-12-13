"use client";

import * as React from "react";
import { toast } from "sonner";
import { Plus, Search, CheckCircle2, Ban, BadgeIndianRupee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select-native";
import type {
  BookingRecord,
  BookingStatus,
  CelebrationCategoryRecord,
  PaymentRecord,
} from "@/types/database";

interface AdminBookingsClientProps {
  initialBookings: BookingRecord[];
  initialPayments: PaymentRecord[];
  categories: CelebrationCategoryRecord[];
  venueId: string;
}

export function AdminBookingsClient({
  initialBookings,
  initialPayments,
  categories,
  venueId,
}: AdminBookingsClientProps) {
  const [bookings, setBookings] = React.useState(initialBookings);
  const [payments, setPayments] = React.useState(initialPayments);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [dateFilter, setDateFilter] = React.useState("");
  const [showManualForm, setShowManualForm] = React.useState(false);

  // Manual booking fields
  const [mName, setMName] = React.useState("");
  const [mEmail, setMEmail] = React.useState("");
  const [mPhone, setMPhone] = React.useState("");
  const [mDate, setMDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [mTime, setMTime] = React.useState("10:00");
  const [mDuration, setMDuration] = React.useState(2);
  const [mGuests, setMGuests] = React.useState(25);
  const [mCategory, setMCategory] = React.useState(categories[0]?.id || "");
  const [submitting, setSubmitting] = React.useState(false);

  const refreshData = async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setBookings(json.bookings || []);
      setPayments(json.payments || []);
    }
  };

  const handleStatusChange = async (bookingId: string, status: BookingStatus) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Update failed");
      return;
    }
    toast.success(`Booking marked ${status}`);
    await refreshData();
  };

  const handleVerifyPayment = async (payment: PaymentRecord) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: payment.booking_id,
        paymentId: payment.id,
        amount: payment.amount,
        paymentType: payment.payment_type,
        provider: payment.provider,
        action: "verify_existing",
      }),
    });
    if (!res.ok) {
      toast.error("Failed to verify payment");
      return;
    }
    toast.success("UPI payment verified and booking confirmed");
    await refreshData();
  };

  const handleRecordManualPayment = async (booking: BookingRecord, type: "advance" | "full") => {
    const remaining = Math.max(0, booking.total_amount - booking.paid_amount);
    const amount =
      type === "advance" && booking.advance_required > 0 && booking.paid_amount === 0
        ? booking.advance_required
        : remaining;
    if (amount <= 0) {
      toast.info("Booking is already fully paid.");
      return;
    }

    const res = await fetch("/api/admin/bookings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: booking.id,
        amount,
        paymentType: type,
        provider: "admin_recorded",
        action: "record_manual",
      }),
    });
    if (!res.ok) {
      toast.error("Could not record payment");
      return;
    }
    toast.success(`Recorded ₹${amount.toLocaleString("en-IN")} (${type})`);
    await refreshData();
  };

  const handleCreateManualBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId,
          categoryId: mCategory || null,
          date: mDate,
          startTime: mTime,
          durationHours: mDuration,
          guestCount: mGuests,
          customerName: mName,
          customerEmail: mEmail,
          customerPhone: mPhone,
          paymentMethod: "pay_at_venue",
          source: "admin_manual",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Failed to add manual booking");
        return;
      }
      toast.success(`Manual booking ${json.booking.booking_code} created`);
      setShowManualForm(false);
      setMName("");
      setMEmail("");
      setMPhone("");
      await refreshData();
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter !== "all" && b.status !== statusFilter) return false;
    if (dateFilter && b.booking_date !== dateFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        b.booking_code.toLowerCase().includes(q) ||
        b.customer_name.toLowerCase().includes(q) ||
        b.customer_email.toLowerCase().includes(q) ||
        b.customer_phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const pendingPayments = payments.filter((p) => p.status === "pending_verification");

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Bookings & Payment Verification
          </h1>
          <p className="text-sm text-muted-foreground">
            Search, confirm, cancel, verify manual UPI references, or create manual bookings.
          </p>
        </div>
        <Button type="button" onClick={() => setShowManualForm((p) => !p)}>
          <Plus className="mr-1.5 h-4 w-4" />
          Add Manual Booking
        </Button>
      </div>

      {showManualForm && (
        <form
          onSubmit={handleCreateManualBooking}
          className="rounded-lg border border-border bg-card p-6 grid gap-4 sm:grid-cols-3"
        >
          <div className="space-y-1.5">
            <Label>Customer Name</Label>
            <Input value={mName} onChange={(e) => setMName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Email</Label>
            <Input type="email" value={mEmail} onChange={(e) => setMEmail(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Phone</Label>
            <Input value={mPhone} onChange={(e) => setMPhone(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Start Time (HH:MM)</Label>
            <Input type="time" value={mTime} onChange={(e) => setMTime(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Duration (Hours)</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={mDuration}
              onChange={(e) => setMDuration(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Guests</Label>
            <Input
              type="number"
              min={1}
              value={mGuests}
              onChange={(e) => setMGuests(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Category</Label>
            <NativeSelect value={mCategory} onChange={(e) => setMCategory(e.target.value)}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </NativeSelect>
          </div>
          <div className="sm:col-span-3 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowManualForm(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Creating..." : "Confirm Manual Booking"}
            </Button>
          </div>
        </form>
      )}

      {pendingPayments.length > 0 && (
        <section className="rounded-lg border border-border bg-card p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Pending Manual UPI Verifications ({pendingPayments.length})
          </h2>
          <div className="divide-y divide-border text-sm">
            {pendingPayments.map((pay) => (
              <div
                key={pay.id}
                className="py-3 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono text-xs font-semibold text-foreground">
                    Ref: {pay.payment_reference} · UTR: {pay.transaction_id || "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Amount: ₹{pay.amount.toLocaleString("en-IN")} ({pay.payment_type})
                  </p>
                </div>
                <Button size="sm" onClick={() => void handleVerifyPayment(pay)}>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                  Verify & Confirm
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search code, name, email, phone..."
            className="pl-9"
          />
        </div>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by booking date"
        />
        <NativeSelect value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </NativeSelect>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Code</th>
              <th className="px-4 py-3 text-left font-medium">Guest</th>
              <th className="px-4 py-3 text-left font-medium">Schedule</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Total / Paid</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No matching bookings found.
                </td>
              </tr>
            ) : (
              filtered.map((b) => (
                <tr key={b.id} className="hover:bg-secondary/20">
                  <td className="px-4 py-3 font-mono text-xs font-medium">{b.booking_code}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{b.customer_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {b.customer_phone} · {b.customer_email}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    {b.booking_date} · {b.duration_hours}h ({b.guest_count} guests)
                  </td>
                  <td className="px-4 py-3 text-xs capitalize">
                    <div>{b.status}</div>
                    <div className="text-muted-foreground">
                      {b.payment_status.replace(/_/g, " ")}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                    <div>₹{b.total_amount.toLocaleString("en-IN")}</div>
                    <div className="text-muted-foreground">
                      Paid ₹{b.paid_amount.toLocaleString("en-IN")}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {b.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleStatusChange(b.id, "confirmed")}
                        >
                          Confirm
                        </Button>
                      )}
                      {b.paid_amount < b.total_amount && b.status !== "cancelled" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void handleRecordManualPayment(b, "full")}
                        >
                          <BadgeIndianRupee className="mr-1 h-3.5 w-3.5" />
                          Mark Paid
                        </Button>
                      )}
                      {b.status !== "cancelled" && b.status !== "completed" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => void handleStatusChange(b.id, "cancelled")}
                        >
                          <Ban className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

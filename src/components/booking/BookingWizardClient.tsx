"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Calendar,
  Users,
  Tag,
  ShieldCheck,
  MessageCircle,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select-native";
import { calculateBookingPricing } from "@/lib/booking/pricing";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import type { AvailabilityResult, SlotStatus } from "@/lib/booking/availability";
import type {
  BookingRecord,
  BusinessSettingsRecord,
  CelebrationCategoryRecord,
  OperatingHourRecord,
  PackageRecord,
  PackageServiceRecord,
  PaymentMethod,
  TemporaryReservationRecord,
  VenueRecord,
} from "@/types/database";
import { cn } from "@/lib/utils";

interface BookingWizardClientProps {
  venue: VenueRecord;
  settings: BusinessSettingsRecord;
  operatingHours: OperatingHourRecord[];
  categories: CelebrationCategoryRecord[];
  packages: PackageRecord[];
  packageServices: PackageServiceRecord[];
  initialDate?: string;
  initialStartTime?: string;
  initialDuration?: number;
  initialCategoryId?: string;
  initialPackageId?: string;
  userEmail?: string | null;
  userName?: string | null;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function makeClientToken(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const slotStateLabel: Record<SlotStatus, string> = {
  available: "Available",
  booked: "Booked",
  reserved: "Held",
  blocked: "Blocked",
};

export function BookingWizardClient({
  venue,
  settings,
  operatingHours,
  categories,
  packages,
  packageServices,
  initialDate,
  initialStartTime,
  initialDuration,
  initialCategoryId,
  initialPackageId,
  userEmail,
  userName,
}: BookingWizardClientProps) {
  const [sessionToken] = React.useState(() => makeClientToken("sess"));
  const [idempotencyKey, setIdempotencyKey] = React.useState(() => makeClientToken("book"));

  const [categoryId, setCategoryId] = React.useState(
    initialCategoryId || categories[0]?.id || ""
  );
  const [packageId, setPackageId] = React.useState(initialPackageId || "");
  const [date, setDate] = React.useState(initialDate || getTodayDateString());
  const [durationHours, setDurationHours] = React.useState(
    initialDuration || Math.max(2, settings.min_duration_hours)
  );
  const [selectedStartTime, setSelectedStartTime] = React.useState(initialStartTime || "");
  const [guestCount, setGuestCount] = React.useState(20);
  const [selectedAddonIds, setSelectedAddonIds] = React.useState<string[]>([]);

  const [couponInput, setCouponInput] = React.useState("");
  const [appliedCoupon, setAppliedCoupon] = React.useState<{
    code: string;
    discountAmount: number;
    description: string;
  } | null>(null);

  const [customerName, setCustomerName] = React.useState(userName || "");
  const [customerEmail, setCustomerEmail] = React.useState(userEmail || "");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [notes, setNotes] = React.useState("");

  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("pay_at_venue");
  const [transactionId, setTransactionId] = React.useState("");

  const [availability, setAvailability] = React.useState<AvailabilityResult | null>(null);
  const [loadingSlots, setLoadingSlots] = React.useState(true);
  const [activeHold, setActiveHold] = React.useState<TemporaryReservationRecord | null>(null);
  const [holdSecondsLeft, setHoldSecondsLeft] = React.useState<number>(0);
  const [holdingSlot, setHoldingSlot] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [confirmedResult, setConfirmedResult] = React.useState<{
    booking: BookingRecord;
    paymentInstructions: string;
    upiDeepLink?: string;
  } | null>(null);

  const loadSlots = React.useCallback(async () => {
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `/api/availability?date=${encodeURIComponent(date)}&duration=${durationHours}&sessionToken=${encodeURIComponent(
          sessionToken
        )}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok) {
        setAvailability(json as AvailabilityResult);
      }
    } finally {
      setLoadingSlots(false);
    }
  }, [date, durationHours, sessionToken]);

  React.useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  React.useEffect(() => {
    if (!activeHold) {
      setHoldSecondsLeft(0);
      return;
    }
    const tick = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeHold.expires_at).getTime() - Date.now()) / 1000)
      );
      setHoldSecondsLeft(diff);
      if (diff === 0) {
        setActiveHold(null);
        setSelectedStartTime("");
        void loadSlots();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeHold, loadSlots]);

  const handleSelectSlot = async (startTime: string) => {
    setHoldingSlot(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          date,
          startTime,
          durationHours,
          sessionToken,
          idempotencyKey: makeClientToken("hold"),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Slot is no longer available");
        await loadSlots();
        return;
      }
      setSelectedStartTime(startTime);
      setActiveHold(json.reservation as TemporaryReservationRecord);
      toast.success(`Slot ${startTime} reserved for 10 minutes while you complete checkout.`);
    } catch {
      toast.error("Could not hold this time slot. Please try again.");
    } finally {
      setHoldingSlot(false);
    }
  };

  const selectedPackage = packages.find((p) => p.id === packageId) ?? null;
  const selectedAddons = packageServices.filter((s) => selectedAddonIds.includes(s.id));
  const dow = new Date(`${date}T00:00:00Z`).getUTCDay();
  const opHour = operatingHours.find((h) => h.day_of_week === dow) ?? null;

  const basePricing = calculateBookingPricing({
    date,
    durationHours,
    guestCount,
    venue,
    settings,
    operatingHour: opHour,
    selectedPackage,
    selectedAddons,
    coupon: null,
  });

  const effectiveDiscount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(0, Math.round((basePricing.subtotal - effectiveDiscount) * 100) / 100);
  const advanceAmount = Math.round(
    ((finalTotal * Math.min(100, Math.max(0, settings.advance_payment_percentage))) / 100) * 100
  ) / 100;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponInput.trim(), subtotal: basePricing.subtotal }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Coupon could not be applied");
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon({
      code: json.code,
      discountAmount: json.discountAmount,
      description: json.description,
    });
    toast.success(`Coupon ${json.code} applied (-₹${json.discountAmount.toLocaleString("en-IN")})`);
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStartTime) {
      toast.error("Please select an available time slot first.");
      return;
    }
    if (paymentMethod === "upi_manual" && transactionId.trim().length < 6) {
      toast.error("Please enter your UPI transaction reference (at least 6 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          venueId: venue.id,
          categoryId: categoryId || null,
          packageId: packageId || null,
          date,
          startTime: selectedStartTime,
          durationHours,
          guestCount,
          customerName,
          customerEmail,
          customerPhone,
          selectedAddonIds,
          couponCode: appliedCoupon?.code || null,
          paymentMethod,
          transactionId: paymentMethod === "upi_manual" ? transactionId.trim() : null,
          notes,
          sessionToken,
          idempotencyKey,
          source: "online",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Booking failed");
        if (res.status === 409) {
          setSelectedStartTime("");
          setActiveHold(null);
          setIdempotencyKey(makeClientToken("book"));
          await loadSlots();
        }
        return;
      }

      setConfirmedResult(json);
      toast.success("Booking submitted successfully!");
    } catch {
      toast.error("Network error while submitting booking.");
    } finally {
      setSubmitting(false);
    }
  };

  const durations = Array.from(
    { length: Math.max(1, settings.max_duration_hours - settings.min_duration_hours + 1) },
    (_, i) => settings.min_duration_hours + i
  );

  if (confirmedResult) {
    const b = confirmedResult.booking;
    const whatsappLink = buildWhatsAppUrl(settings.whatsapp_number, "booking", {
      businessName: settings.business_name,
      bookingCode: b.booking_code,
      eventDate: b.booking_date,
    });

    return (
      <div className="mx-auto max-w-2xl rounded-lg border border-border bg-card p-8 space-y-6">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="h-8 w-8 text-primary shrink-0 mt-1" />
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-accent">
              Booking Recorded
            </p>
            <h2 className="font-display text-3xl font-semibold text-foreground">
              Reference {b.booking_code}
            </h2>
            <p className="text-sm text-muted-foreground">
              Status: <strong className="text-foreground capitalize">{b.status}</strong> · Payment:{" "}
              <strong className="text-foreground capitalize">
                {b.payment_status.replace(/_/g, " ")}
              </strong>
            </p>
          </div>
        </div>

        <div className="rounded-md border border-border bg-secondary/40 p-5 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Guest</span>
            <span className="font-medium text-foreground">{b.customer_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Date & Duration</span>
            <span className="font-medium tabular-nums text-foreground">
              {b.booking_date} · {b.duration_hours} {b.duration_hours === 1 ? "hour" : "hours"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Guests</span>
            <span className="font-medium tabular-nums text-foreground">{b.guest_count}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-2 mt-2">
            <span className="font-medium text-foreground">Total Amount</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              ₹{b.total_amount.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        <div className="rounded-md border border-border p-4 text-sm text-muted-foreground leading-relaxed">
          {confirmedResult.paymentInstructions}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button asChild>
            <Link href={`/my-bookings/${b.id}`}>View Booking Details</Link>
          </Button>
          {whatsappLink && (
            <Button asChild variant="outline">
              <a href={whatsappLink} target="_blank" rel="noreferrer">
                <MessageCircle className="mr-2 h-4 w-4" />
                Message on WhatsApp
              </a>
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setConfirmedResult(null);
              setSelectedStartTime("");
              setActiveHold(null);
              setIdempotencyKey(makeClientToken("book"));
              void loadSlots();
            }}
          >
            Book Another Slot
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmitBooking} className="grid gap-10 lg:grid-cols-12 items-start">
      <div className="lg:col-span-8 space-y-10">
        {/* Step 1: Celebration & Package */}
        <section className="space-y-5 border-b border-border pb-8">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              01. Occasion & Package
            </h2>
            <p className="text-sm text-muted-foreground">
              Choose your celebration category, optional package, and expected guest count.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="book-category">Celebration Category</Label>
              <NativeSelect
                id="book-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                <option value="">General Private Celebration</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-package">Package (Optional)</Label>
              <NativeSelect
                id="book-package"
                value={packageId}
                onChange={(e) => {
                  const nextId = e.target.value;
                  setPackageId(nextId);
                  const pkg = packages.find((p) => p.id === nextId);
                  if (pkg) {
                    setDurationHours(pkg.duration_hours);
                  }
                }}
              >
                <option value="">Hourly Venue Only (₹{basePricing.hourlyRateApplied}/hr)</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>
                    {pkg.name} — ₹{pkg.base_price.toLocaleString("en-IN")} ({pkg.duration_hours}h)
                  </option>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-guests" className="flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-primary" />
                <span>Number of Guests (Max {venue.capacity})</span>
              </Label>
              <Input
                id="book-guests"
                type="number"
                min={1}
                max={venue.capacity}
                value={guestCount}
                onChange={(e) => setGuestCount(Math.max(1, Number(e.target.value)))}
                required
              />
            </div>
          </div>
        </section>

        {/* Step 2: Date, Duration & Live Slots */}
        <section className="space-y-5 border-b border-border pb-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-foreground">
                02. Date, Duration & Slot Availability
              </h2>
              <p className="text-sm text-muted-foreground">
                Selecting a slot places an exclusive 10-minute hold to prevent double-booking.
              </p>
            </div>
            {activeHold && holdSecondsLeft > 0 && (
              <div className="rounded-md border border-primary/30 bg-primary/5 px-3 py-1.5 font-mono text-xs font-medium text-primary tabular-nums">
                Slot {selectedStartTime} held ·{" "}
                {String(Math.floor(holdSecondsLeft / 60)).padStart(2, "0")}:
                {String(holdSecondsLeft % 60).padStart(2, "0")}
              </div>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="book-date" className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                <span>Event Date</span>
              </Label>
              <Input
                id="book-date"
                type="date"
                min={getTodayDateString()}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSelectedStartTime("");
                  setActiveHold(null);
                }}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="book-duration" className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-primary" />
                <span>Duration</span>
              </Label>
              <NativeSelect
                id="book-duration"
                value={durationHours}
                onChange={(e) => {
                  setDurationHours(Number(e.target.value));
                  setSelectedStartTime("");
                  setActiveHold(null);
                }}
              >
                {durations.map((hrs) => (
                  <option key={hrs} value={hrs}>
                    {hrs} {hrs === 1 ? "Hour" : "Hours"}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {loadingSlots ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-14 rounded-md border border-border bg-secondary/40 animate-pulse" />
              ))}
            </div>
          ) : !availability || !availability.isOpen ? (
            <p className="text-sm text-muted-foreground rounded-md border border-border p-4">
              Venue is closed on the selected date. Please pick another day.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {availability.slots.map((slot) => {
                const isSelected = selectedStartTime === slot.startTime;
                const isAvailable = slot.status === "available";
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    disabled={!isAvailable || holdingSlot}
                    onClick={() => void handleSelectSlot(slot.startTime)}
                    className={cn(
                      "rounded-md border px-3 py-3 text-left transition-colors",
                      isSelected
                        ? "border-primary bg-primary text-primary-foreground"
                        : isAvailable
                        ? "border-border bg-card hover:border-primary text-foreground"
                        : "border-border/60 bg-secondary/40 text-muted-foreground cursor-not-allowed opacity-70"
                    )}
                  >
                    <div className="font-mono text-sm font-semibold tabular-nums">
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div className="text-[11px] mt-0.5 opacity-85">
                      {isSelected ? "Selected & Held" : slotStateLabel[slot.status]}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 3: Optional Add-on Services */}
        {packageServices.length > 0 && (
          <section className="space-y-4 border-b border-border pb-8">
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-semibold text-foreground">
                03. Optional Add-on Services
              </h2>
              <p className="text-sm text-muted-foreground">
                Enhance your setup with optional venue services.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {packageServices.map((srv) => {
                const checked = selectedAddonIds.includes(srv.id);
                return (
                  <label
                    key={srv.id}
                    className={cn(
                      "flex items-start gap-3 rounded-md border p-4 cursor-pointer transition-colors",
                      checked ? "border-primary bg-primary/5" : "border-border bg-card"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setSelectedAddonIds((prev) =>
                          e.target.checked
                            ? [...prev, srv.id]
                            : prev.filter((id) => id !== srv.id)
                        );
                      }}
                      className="mt-1 h-4 w-4 accent-primary"
                    />
                    <div className="flex-1 text-sm">
                      <div className="flex items-center justify-between gap-2 font-medium text-foreground">
                        <span>{srv.name}</span>
                        <span className="font-mono tabular-nums text-xs">
                          +₹{srv.price.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{srv.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>
        )}

        {/* Step 4: Customer Details */}
        <section className="space-y-5 border-b border-border pb-8">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              04. Your Contact Details
            </h2>
            <p className="text-sm text-muted-foreground">
              We use these details to share your booking confirmation and coordinate event setup.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cust-name">Full Name</Label>
              <Input
                id="cust-name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your full name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cust-phone">Phone / WhatsApp Number</Label>
              <Input
                id="cust-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                required
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="cust-email">Email Address</Label>
              <Input
                id="cust-email"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="cust-notes">Special Requests or Decor Notes (Optional)</Label>
              <Textarea
                id="cust-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Seating preferences, cake table setup, theme colors..."
              />
            </div>
          </div>
        </section>

        {/* Step 5: Payment Preference */}
        <section className="space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-foreground">
              05. Payment Preference
            </h2>
            <p className="text-sm text-muted-foreground">
              No card gateway fees required. Choose Pay at Venue or Manual UPI transfer.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label
              className={cn(
                "rounded-md border p-4 cursor-pointer space-y-1",
                paymentMethod === "pay_at_venue"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card"
              )}
            >
              <div className="flex items-center gap-2 font-medium text-sm text-foreground">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "pay_at_venue"}
                  onChange={() => setPaymentMethod("pay_at_venue")}
                  className="accent-primary"
                />
                <span>Pay at Venue</span>
              </div>
              <p className="text-xs text-muted-foreground pl-5">
                Reserve your slot now and complete payment directly at the venue.
              </p>
            </label>

            <label
              className={cn(
                "rounded-md border p-4 cursor-pointer space-y-1",
                paymentMethod === "upi_manual"
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card"
              )}
            >
              <div className="flex items-center gap-2 font-medium text-sm text-foreground">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "upi_manual"}
                  onChange={() => setPaymentMethod("upi_manual")}
                  className="accent-primary"
                />
                <span>Manual UPI Transfer</span>
              </div>
              <p className="text-xs text-muted-foreground pl-5">
                Transfer advance or total via UPI and submit your transaction ID for verification.
              </p>
            </label>
          </div>

          {paymentMethod === "upi_manual" && (
            <div className="rounded-md border border-border bg-secondary/40 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    Venue UPI ID
                  </p>
                  <p className="font-mono text-sm font-semibold text-foreground mt-0.5">
                    {settings.upi_id || "UPI ID not yet configured — check with venue on WhatsApp"}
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
                    Copy UPI ID
                  </Button>
                )}
              </div>

              <div className="text-sm text-muted-foreground">
                Amount to pay ({settings.advance_payment_percentage}% advance):{" "}
                <strong className="font-mono text-foreground tabular-nums">
                  ₹{(advanceAmount > 0 ? advanceAmount : finalTotal).toLocaleString("en-IN")}
                </strong>
              </div>

              <div className="space-y-2">
                <Label htmlFor="upi-utr">UPI Transaction Reference / UTR Number</Label>
                <Input
                  id="upi-utr"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                  placeholder="Enter 12-digit UTR / UPI Reference ID"
                  required={paymentMethod === "upi_manual"}
                />
                <p className="text-xs text-muted-foreground">
                  Your booking will be marked <strong>Pending Verification</strong> until our team
                  confirms receipt.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Right Summary Column */}
      <aside className="lg:col-span-4 lg:sticky lg:top-24 rounded-lg border border-border bg-card p-6 space-y-5">
        <div className="space-y-1 border-b border-border pb-4">
          <h3 className="font-display text-2xl font-semibold text-foreground">Booking Summary</h3>
          <p className="text-xs text-muted-foreground">
            {venue.name} · {date}
            {selectedStartTime ? ` · ${selectedStartTime} (${durationHours}h)` : ""}
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">
              {selectedPackage ? selectedPackage.name : `Venue (${durationHours}h)`}
            </span>
            <span className="font-mono tabular-nums text-foreground">
              ₹{basePricing.baseAmount.toLocaleString("en-IN")}
            </span>
          </div>

          {basePricing.addonsAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">
                Add-on Services ({selectedAddons.length})
              </span>
              <span className="font-mono tabular-nums text-foreground">
                ₹{basePricing.addonsAmount.toLocaleString("en-IN")}
              </span>
            </div>
          )}

          {effectiveDiscount > 0 && (
            <div className="flex justify-between text-primary">
              <span>Coupon ({appliedCoupon?.code})</span>
              <span className="font-mono tabular-nums">
                -₹{effectiveDiscount.toLocaleString("en-IN")}
              </span>
            </div>
          )}

          <div className="border-t border-border pt-3 flex justify-between font-semibold text-base">
            <span>Total Estimate</span>
            <span className="font-mono tabular-nums text-foreground">
              ₹{finalTotal.toLocaleString("en-IN")}
            </span>
          </div>

          {settings.advance_payment_percentage > 0 && (
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Advance ({settings.advance_payment_percentage}%)</span>
              <span className="font-mono tabular-nums">
                ₹{advanceAmount.toLocaleString("en-IN")}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <Label htmlFor="coupon-input" className="text-xs flex items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-primary" />
            <span>Promo / Coupon Code</span>
          </Label>
          <div className="flex gap-2">
            <Input
              id="coupon-input"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value)}
              placeholder="e.g. CELEBRATE10"
              className="h-9 text-xs"
            />
            <Button type="button" size="sm" variant="outline" onClick={() => void handleApplyCoupon()}>
              Apply
            </Button>
          </div>
        </div>

        <Button type="submit" className="w-full" disabled={submitting || !selectedStartTime}>
          {submitting ? "Submitting Booking..." : "Confirm Booking Request"}
        </Button>

        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" />
          <span>
            Protected against double-bookings via server-side slot locking and {settings.buffer_minutes}
            -minute turnaround buffer.
          </span>
        </div>
      </aside>
    </form>
  );
}

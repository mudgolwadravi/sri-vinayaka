"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Bell, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BookingRecord, NotificationRecord } from "@/types/database";

interface MyBookingsClientProps {
  initialBookings: BookingRecord[];
  initialNotifications: NotificationRecord[];
  authenticatedEmail: string | null;
}

export function MyBookingsClient({
  initialBookings,
  initialNotifications,
  authenticatedEmail,
}: MyBookingsClientProps) {
  const [bookings, setBookings] = React.useState(initialBookings);
  const [notifications] = React.useState(initialNotifications);
  const [lookupEmail, setLookupEmail] = React.useState(authenticatedEmail || "");
  const [lookupCode, setLookupCode] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleLookupByEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupEmail.trim() || !lookupCode.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(
        `/api/bookings?email=${encodeURIComponent(lookupEmail.trim())}&code=${encodeURIComponent(lookupCode.trim())}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      setBookings((json.bookings as BookingRecord[]) || []);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleLookupByEmail}
          className="rounded-lg border border-border bg-card p-6 space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Find Reservation</h2>
            <p className="text-xs text-muted-foreground">
              Enter both the checkout email address and booking code (e.g. SVAC-261220-ABCDE).
            </p>
          </div>
          <div className="space-y-2">
            <Input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="guest@example.com"
              required
            />
            <div className="flex gap-2">
              <Input
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value.trim())}
                placeholder="SVAC-YYMMDD-XXXXX"
                required
              />
              <Button type="submit" disabled={loading || !lookupCode.trim()}>
                <Search className="mr-1.5 h-4 w-4" />
                Find
              </Button>
            </div>
          </div>
        </form>

        <div className="rounded-lg border border-border bg-card p-6 space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-foreground">Open Booking Code Directly</h2>
            <p className="text-xs text-muted-foreground">
              Have a booking reference such as SVAC-261220-ABCDE? Jump straight to its details.
            </p>
          </div>
          <div className="flex gap-2">
            <Label htmlFor="code-lookup" className="sr-only">
              Booking Code
            </Label>
            <Input
              id="code-lookup"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value.trim())}
              placeholder="SVAC-YYMMDD-XXXXX"
            />
            <Button asChild disabled={!lookupCode}>
              <Link href={lookupCode ? `/my-bookings/${encodeURIComponent(lookupCode)}` : "#"}>
                Open
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {notifications.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Bell className="h-4 w-4 text-primary" />
            <span>In-App Booking Notifications</span>
          </h2>
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {notifications.map((n) => (
              <div key={n.id} className="p-4 flex items-start justify-between gap-4 text-sm">
                <div>
                  <p className="font-medium text-foreground">{n.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                </div>
                <span className="text-xs text-muted-foreground tabular-nums whitespace-nowrap">
                  {new Date(n.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-foreground">Reservations</h2>

        {bookings.length === 0 ? (
          <div className="rounded-lg border border-border bg-card p-10 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              No bookings found yet. Search by your checkout email or reserve a new slot.
            </p>
            <Button asChild size="sm">
              <Link href="/book">Book a Celebration</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4">
            {bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-lg border border-border bg-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span className="font-mono font-semibold text-foreground">{b.booking_code}</span>
                    <span>·</span>
                    <span className="capitalize">{b.status}</span>
                    <span>·</span>
                    <span className="capitalize">
                      Payment: {b.payment_status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground tabular-nums">
                    {b.booking_date} · {b.duration_hours}{" "}
                    {b.duration_hours === 1 ? "hour" : "hours"} · {b.guest_count} guests
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                    ₹{b.total_amount.toLocaleString("en-IN")}
                  </span>
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/my-bookings/${b.id}`}>
                      Details
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

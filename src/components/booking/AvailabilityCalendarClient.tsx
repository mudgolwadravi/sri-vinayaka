"use client";

import * as React from "react";
import Link from "next/link";
import { Calendar, Clock, ArrowRight, CheckCircle2, Ban, Hourglass, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select-native";
import type { AvailabilityResult, SlotStatus } from "@/lib/booking/availability";
import { cn } from "@/lib/utils";

interface AvailabilityCalendarClientProps {
  minDuration: number;
  maxDuration: number;
  bufferMinutes: number;
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const statusMeta: Record<
  SlotStatus,
  { label: string; badgeClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  available: {
    label: "Available",
    badgeClass: "border-emerald-700/30 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2,
  },
  booked: {
    label: "Booked",
    badgeClass: "border-rose-700/30 bg-rose-50 text-rose-900",
    Icon: Lock,
  },
  reserved: {
    label: "Temp Reserved",
    badgeClass: "border-amber-700/30 bg-amber-50 text-amber-900",
    Icon: Hourglass,
  },
  blocked: {
    label: "Blocked",
    badgeClass: "border-stone-400/50 bg-stone-100 text-stone-700",
    Icon: Ban,
  },
};

export function AvailabilityCalendarClient({
  minDuration,
  maxDuration,
  bufferMinutes,
}: AvailabilityCalendarClientProps) {
  const [date, setDate] = React.useState(getTodayDateString);
  const [duration, setDuration] = React.useState(Math.max(2, minDuration));
  const [data, setData] = React.useState<AvailabilityResult | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadAvailability = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/availability?date=${encodeURIComponent(date)}&duration=${duration}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Unable to fetch availability");
      setData(json as AvailabilityResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load availability");
    } finally {
      setLoading(false);
    }
  }, [date, duration]);

  React.useEffect(() => {
    void loadAvailability();
  }, [loadAvailability]);

  const durations = Array.from(
    { length: Math.max(1, maxDuration - minDuration + 1) },
    (_, i) => minDuration + i
  );

  return (
    <div className="space-y-8">
      <div className="grid gap-4 rounded-lg border border-border bg-card p-6 md:grid-cols-3 md:items-end">
        <div className="space-y-2">
          <Label htmlFor="avail-date" className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            <span>Select Date</span>
          </Label>
          <Input
            id="avail-date"
            type="date"
            min={getTodayDateString()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="avail-duration" className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <span>Celebration Duration</span>
          </Label>
          <NativeSelect
            id="avail-duration"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          >
            {durations.map((hrs) => (
              <option key={hrs} value={hrs}>
                {hrs} {hrs === 1 ? "Hour" : "Hours"}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => void loadAvailability()}>
            Refresh Slots
          </Button>
          <Button asChild>
            <Link href={`/book?date=${encodeURIComponent(date)}&duration=${duration}`}>
              Go to Booking
              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-5">
          {(["available", "booked", "reserved", "blocked"] as SlotStatus[]).map((status) => {
            const meta = statusMeta[status];
            const Icon = meta.Icon;
            return (
              <span key={status} className="inline-flex items-center gap-1.5 font-medium text-foreground">
                <Icon className="h-3.5 w-3.5" />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
        <span className="tabular-nums">
          Turnaround buffer between events: {bufferMinutes} mins
        </span>
      </div>

      {loading && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-lg border border-border bg-secondary/40 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
          {error}
        </div>
      )}

      {!loading && !error && data && !data.isOpen && (
        <div className="rounded-lg border border-border bg-card p-8 text-center space-y-2">
          <p className="text-base font-medium text-foreground">
            Venue is closed on this day of the week.
          </p>
          <p className="text-sm text-muted-foreground">
            Please choose another date or contact us via WhatsApp for special requests.
          </p>
        </div>
      )}

      {!loading && !error && data && data.isOpen && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.slots.map((slot) => {
            const meta = statusMeta[slot.status];
            const Icon = meta.Icon;
            const isAvailable = slot.status === "available";

            return (
              <div
                key={slot.startTime}
                className={cn(
                  "rounded-lg border p-4 flex flex-col justify-between gap-3 transition-colors",
                  isAvailable
                    ? "border-border bg-card hover:border-primary"
                    : "border-border/70 bg-secondary/30 opacity-85"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                      {slot.startTime} – {slot.endTime}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {duration} {duration === 1 ? "hour" : "hours"}
                      {slot.reason ? ` · ${slot.reason}` : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                      meta.badgeClass
                    )}
                  >
                    <Icon className="h-3 w-3" />
                    <span>{meta.label}</span>
                  </span>
                </div>

                {isAvailable ? (
                  <Button asChild size="sm" className="w-full">
                    <Link
                      href={`/book?date=${encodeURIComponent(date)}&startTime=${encodeURIComponent(
                        slot.startTime
                      )}&duration=${duration}`}
                    >
                      Reserve This Slot
                    </Link>
                  </Button>
                ) : (
                  <Button size="sm" variant="outline" disabled className="w-full">
                    Unavailable
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

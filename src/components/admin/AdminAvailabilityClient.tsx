"use client";

import * as React from "react";
import { toast } from "sonner";
import { Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/select-native";
import type {
  BlockedSlotRecord,
  BusinessSettingsRecord,
  OperatingHourRecord,
} from "@/types/database";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface AdminAvailabilityClientProps {
  initialHours: OperatingHourRecord[];
  initialBlocked: BlockedSlotRecord[];
  settings: BusinessSettingsRecord;
  venueId: string;
}

export function AdminAvailabilityClient({
  initialHours,
  initialBlocked,
  settings,
  venueId,
}: AdminAvailabilityClientProps) {
  const [hours, setHours] = React.useState(initialHours);
  const [blocked, setBlocked] = React.useState(initialBlocked);
  const [bufferMinutes, setBufferMinutes] = React.useState(settings.buffer_minutes);
  const [minHours, setMinHours] = React.useState(settings.min_duration_hours);
  const [maxHours, setMaxHours] = React.useState(settings.max_duration_hours);

  const [blockType, setBlockType] = React.useState<"full_day" | "time_interval" | "holiday">(
    "full_day"
  );
  const [blockDate, setBlockDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = React.useState("12:00");
  const [endTime, setEndTime] = React.useState("15:00");
  const [reason, setReason] = React.useState("");

  const handleSaveHours = async () => {
    const [hoursRes, settingsRes] = await Promise.all([
      fetch("/api/admin/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operatingHours: hours }),
      }),
      fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buffer_minutes: bufferMinutes,
          min_duration_hours: minHours,
          max_duration_hours: maxHours,
        }),
      }),
    ]);

    if (!hoursRes.ok || !settingsRes.ok) {
      toast.error("Failed to save operating hours");
      return;
    }
    toast.success("Operating hours and booking duration rules saved");
  };

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        venueId,
        blockType,
        blockDate,
        startTime: blockType === "time_interval" ? startTime : undefined,
        endTime: blockType === "time_interval" ? endTime : undefined,
        reason: reason.trim(),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      toast.error(json.error || "Could not block slot");
      return;
    }
    setBlocked((prev) => [...prev, json.blockedSlot as BlockedSlotRecord]);
    setReason("");
    toast.success("Blocked period added");
  };

  const handleDeleteBlock = async (id: string) => {
    const res = await fetch(`/api/admin/availability?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      toast.error("Could not remove block");
      return;
    }
    setBlocked((prev) => prev.filter((b) => b.id !== id));
    toast.success("Blocked slot removed");
  };

  return (
    <div className="space-y-10">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Operating Hours, Buffers & Blocked Dates
        </h1>
        <p className="text-sm text-muted-foreground">
          Configure weekly open days, turnaround buffers, allowed durations, and holiday blocks.
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Turnaround Buffer (Minutes)</Label>
            <Input
              type="number"
              min={0}
              max={240}
              value={bufferMinutes}
              onChange={(e) => setBufferMinutes(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Min Duration (Hours)</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={minHours}
              onChange={(e) => setMinHours(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Max Duration (Hours)</Label>
            <Input
              type="number"
              min={1}
              max={12}
              value={maxHours}
              onChange={(e) => setMaxHours(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="divide-y divide-border border-t border-border">
          {hours.map((row, idx) => (
            <div
              key={row.day_of_week}
              className="py-3 grid gap-3 sm:grid-cols-4 items-center text-sm"
            >
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={row.is_open}
                  onChange={(e) => {
                    const next = [...hours];
                    next[idx] = { ...row, is_open: e.target.checked };
                    setHours(next);
                  }}
                  className="accent-primary"
                />
                <span>{DAY_NAMES[row.day_of_week]}</span>
              </label>

              <Input
                type="time"
                value={row.open_time.slice(0, 5)}
                disabled={!row.is_open}
                onChange={(e) => {
                  const next = [...hours];
                  next[idx] = { ...row, open_time: `${e.target.value}:00` };
                  setHours(next);
                }}
              />
              <Input
                type="time"
                value={row.close_time.slice(0, 5)}
                disabled={!row.is_open}
                onChange={(e) => {
                  const next = [...hours];
                  next[idx] = { ...row, close_time: `${e.target.value}:00` };
                  setHours(next);
                }}
              />
              <span className="text-xs text-muted-foreground">
                {row.is_open ? "Open for bookings" : "Closed"}
              </span>
            </div>
          ))}
        </div>

        <Button type="button" onClick={() => void handleSaveHours()}>
          Save Schedule & Rules
        </Button>
      </section>

      <section className="rounded-lg border border-border bg-card p-6 space-y-6">
        <h2 className="font-display text-2xl font-semibold text-foreground">
          Block Dates, Intervals & Holidays
        </h2>

        <form onSubmit={handleCreateBlock} className="grid gap-4 sm:grid-cols-4 items-end">
          <div className="space-y-1.5">
            <Label>Block Type</Label>
            <NativeSelect
              value={blockType}
              onChange={(e) =>
                setBlockType(e.target.value as "full_day" | "time_interval" | "holiday")
              }
            >
              <option value="full_day">Full Day</option>
              <option value="time_interval">Time Interval</option>
              <option value="holiday">Holiday</option>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label>Date</Label>
            <Input
              type="date"
              value={blockDate}
              onChange={(e) => setBlockDate(e.target.value)}
              required
            />
          </div>
          {blockType === "time_interval" && (
            <>
              <div className="space-y-1.5">
                <Label>From</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>To</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </>
          )}
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Reason</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Maintenance, Private family day, Festival holiday"
              required
            />
          </div>
          <Button type="submit">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Block
          </Button>
        </form>

        <div className="divide-y divide-border border-t border-border">
          {blocked.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">No blocked dates or intervals.</p>
          ) : (
            blocked.map((blk) => (
              <div
                key={blk.id}
                className="py-3 flex items-center justify-between gap-4 text-sm"
              >
                <div>
                  <p className="font-mono text-xs font-semibold">
                    {blk.block_date} · {blk.block_type.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-muted-foreground">{blk.reason}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleDeleteBlock(blk.id)}
                  aria-label="Remove block"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

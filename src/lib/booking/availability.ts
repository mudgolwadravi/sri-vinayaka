import type {
  BlockedSlotRecord,
  BookingRecord,
  BusinessSettingsRecord,
  OperatingHourRecord,
  TemporaryReservationRecord,
} from "@/types/database";

export type SlotStatus = "available" | "booked" | "reserved" | "blocked";

export interface TimeInterval {
  startMs: number;
  endMs: number;
}

export interface TimelineSlot {
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  startAtIso: string;
  endAtIso: string;
  status: SlotStatus;
  reason?: string;
}

export interface AvailabilityResult {
  date: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  bufferMinutes: number;
  durationHours: number;
  slots: TimelineSlot[];
}

/**
 * Standard interval overlap check:
 * existing_start < requested_end AND existing_end > requested_start
 */
export function intervalsOverlap(a: TimeInterval, b: TimeInterval): boolean {
  return a.startMs < b.endMs && a.endMs > b.startMs;
}

/**
 * Converts local venue date (YYYY-MM-DD) and time (HH:MM) into UTC Date
 * assuming IST (+05:30) as venue timezone so server & browser stay consistent.
 */
export function toVenueTimestamp(dateStr: string, timeStr: string): Date {
  const normalizedTime = timeStr.length === 5 ? `${timeStr}:00` : timeStr;
  return new Date(`${dateStr}T${normalizedTime}+05:30`);
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function getDayOfWeekFromDate(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1)).getUTCDay();
}

export function computeEffectiveRange(
  startAt: Date,
  endAt: Date,
  bufferMinutes: number
): TimeInterval {
  return {
    startMs: startAt.getTime(),
    endMs: endAt.getTime() + bufferMinutes * 60 * 1000,
  };
}

export function evaluateSlotStatus(params: {
  date: string;
  startTime: string;
  durationHours: number;
  bufferMinutes: number;
  bookings: BookingRecord[];
  reservations: TemporaryReservationRecord[];
  blockedSlots: BlockedSlotRecord[];
  sessionToken?: string | null;
  now?: Date;
}): { status: SlotStatus; reason?: string } {
  const now = params.now ?? new Date();
  const reqStart = toVenueTimestamp(params.date, params.startTime);
  const reqEnd = new Date(reqStart.getTime() + params.durationHours * 3600 * 1000);
  const reqEffective = computeEffectiveRange(reqStart, reqEnd, params.bufferMinutes);

  if (reqStart.getTime() <= now.getTime()) {
    return { status: "blocked", reason: "Past time slot" };
  }

  for (const blk of params.blockedSlots) {
    const blkRange: TimeInterval = {
      startMs: new Date(blk.start_at).getTime(),
      endMs: new Date(blk.end_at).getTime(),
    };
    if (intervalsOverlap(reqEffective, blkRange)) {
      return {
        status: "blocked",
        reason: blk.reason || (blk.block_type === "holiday" ? "Holiday" : "Blocked by venue"),
      };
    }
  }

  for (const booking of params.bookings) {
    if (booking.status !== "pending" && booking.status !== "confirmed") continue;
    const bStart = new Date(booking.start_at);
    const bEnd = new Date(booking.end_at);
    const bEffective = computeEffectiveRange(bStart, bEnd, booking.buffer_minutes);
    if (intervalsOverlap(reqEffective, bEffective)) {
      return { status: "booked", reason: "Already booked" };
    }
  }

  for (const res of params.reservations) {
    if (res.status !== "active") continue;
    if (new Date(res.expires_at).getTime() <= now.getTime()) continue;
    if (params.sessionToken && res.session_token === params.sessionToken) continue;

    const rStart = new Date(res.start_at);
    const rEnd = new Date(res.end_at);
    const rEffective = computeEffectiveRange(rStart, rEnd, res.buffer_minutes);
    if (intervalsOverlap(reqEffective, rEffective)) {
      return { status: "reserved", reason: "Temporarily held by another guest" };
    }
  }

  return { status: "available" };
}

export function buildAvailabilityTimeline(params: {
  date: string;
  durationHours: number;
  settings: BusinessSettingsRecord;
  operatingHours: OperatingHourRecord[];
  bookings: BookingRecord[];
  reservations: TemporaryReservationRecord[];
  blockedSlots: BlockedSlotRecord[];
  sessionToken?: string | null;
  now?: Date;
}): AvailabilityResult {
  const dow = getDayOfWeekFromDate(params.date);
  const dayConfig = params.operatingHours.find((h) => h.day_of_week === dow);
  const bufferMinutes = params.settings.buffer_minutes;
  const stepMinutes = params.settings.slot_step_minutes || 60;

  if (dayConfig && !dayConfig.is_open) {
    return {
      date: params.date,
      isOpen: false,
      openTime: dayConfig.open_time.slice(0, 5),
      closeTime: dayConfig.close_time.slice(0, 5),
      bufferMinutes,
      durationHours: params.durationHours,
      slots: [],
    };
  }

  const openTime = dayConfig ? dayConfig.open_time.slice(0, 5) : "09:00";
  const closeTime = dayConfig ? dayConfig.close_time.slice(0, 5) : "22:00";
  const openMins = parseTimeToMinutes(openTime);
  const closeMins = parseTimeToMinutes(closeTime);
  const durationMins = params.durationHours * 60;

  const slots: TimelineSlot[] = [];

  for (let m = openMins; m + durationMins <= closeMins; m += stepMinutes) {
    const startTime = formatMinutesToHHMM(m);
    const endTime = formatMinutesToHHMM(m + durationMins);
    const startAt = toVenueTimestamp(params.date, startTime);
    const endAt = toVenueTimestamp(params.date, endTime);

    const evaluation = evaluateSlotStatus({
      date: params.date,
      startTime,
      durationHours: params.durationHours,
      bufferMinutes,
      bookings: params.bookings,
      reservations: params.reservations,
      blockedSlots: params.blockedSlots,
      sessionToken: params.sessionToken,
      now: params.now,
    });

    slots.push({
      startTime,
      endTime,
      startAtIso: startAt.toISOString(),
      endAtIso: endAt.toISOString(),
      status: evaluation.status,
      reason: evaluation.reason,
    });
  }

  return {
    date: params.date,
    isOpen: true,
    openTime,
    closeTime,
    bufferMinutes,
    durationHours: params.durationHours,
    slots,
  };
}

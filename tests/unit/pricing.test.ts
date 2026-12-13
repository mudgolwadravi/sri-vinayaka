import { describe, expect, it } from "vitest";
import { calculateBookingPricing, computeCouponDiscount, isWeekendDate } from "@/lib/booking/pricing";
import {
  createInitialBusinessSettings,
  createInitialCoupons,
  createInitialPackageServices,
  createInitialPackages,
  createInitialVenue,
} from "@/lib/data/demo-seed";

describe("Booking pricing & coupons", () => {
  const venue = createInitialVenue();
  const settings = createInitialBusinessSettings();
  const packages = createInitialPackages();
  const services = createInitialPackageServices();
  const coupons = createInitialCoupons();

  it("detects weekend vs weekday dates accurately", () => {
    expect(isWeekendDate("2026-12-19")).toBe(true); // Saturday
    expect(isWeekendDate("2026-12-20")).toBe(true); // Sunday
    expect(isWeekendDate("2026-12-21")).toBe(false); // Monday
  });

  it("calculates weekday hourly pricing, add-ons, coupon, and advance", () => {
    const result = calculateBookingPricing({
      date: "2026-12-21",
      durationHours: 3,
      guestCount: 30,
      venue,
      settings,
      selectedPackage: null,
      selectedAddons: [services[0]],
      coupon: coupons[0],
    });

    // 3h * 2000 = 6000 + 1500 addon = 7500; 10% coupon = 750 -> 6750; 30% advance = 2025
    expect(result.isWeekend).toBe(false);
    expect(result.baseAmount).toBe(6000);
    expect(result.addonsAmount).toBe(1500);
    expect(result.discountAmount).toBe(750);
    expect(result.totalAmount).toBe(6750);
    expect(result.advanceRequired).toBe(2025);
  });

  it("applies weekend hourly rate when booking on Saturday or Sunday", () => {
    const result = calculateBookingPricing({
      date: "2026-12-19",
      durationHours: 2,
      guestCount: 20,
      venue,
      settings,
      selectedPackage: null,
      selectedAddons: [],
      coupon: null,
    });

    expect(result.isWeekend).toBe(true);
    expect(result.baseAmount).toBe(5000);
    expect(result.totalAmount).toBe(5000);
  });

  it("calculates package price plus extra hours cleanly", () => {
    const pkg = packages[0]; // 2h @ 4000
    const result = calculateBookingPricing({
      date: "2026-12-21",
      durationHours: 4,
      guestCount: 25,
      venue,
      settings,
      selectedPackage: pkg,
      selectedAddons: [],
      coupon: null,
    });

    expect(result.baseAmount).toBe(8000); // 4000 + (2 * 2000)
  });

  it("rejects coupons below minimum booking threshold", () => {
    const res = computeCouponDiscount(coupons[0], 1500);
    expect(res.discountAmount).toBe(0);
    expect(res.error).toContain("Minimum booking amount");
  });
});

import type {
  BusinessSettingsRecord,
  CouponRecord,
  OperatingHourRecord,
  PackageRecord,
  PackageServiceRecord,
  SelectedAddonItem,
  VenueRecord,
} from "@/types/database";

export interface PricingInput {
  date: string; // YYYY-MM-DD
  durationHours: number;
  guestCount: number;
  venue: VenueRecord;
  settings: BusinessSettingsRecord;
  operatingHour?: OperatingHourRecord | null;
  selectedPackage?: PackageRecord | null;
  selectedAddons: PackageServiceRecord[];
  coupon?: CouponRecord | null;
}

export interface PricingBreakdown {
  hourlyRateApplied: number;
  isWeekend: boolean;
  baseAmount: number;
  addonsAmount: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  advanceRequired: number;
  selectedAddonItems: SelectedAddonItem[];
  couponApplied: string | null;
  couponError?: string;
}

export function isWeekendDate(dateStr: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const day = dt.getUTCDay();
  return day === 0 || day === 6;
}

export function computeCouponDiscount(
  coupon: CouponRecord | null | undefined,
  subtotal: number,
  now = new Date()
): { discountAmount: number; appliedCode: string | null; error?: string } {
  if (!coupon) {
    return { discountAmount: 0, appliedCode: null };
  }
  if (!coupon.is_active) {
    return { discountAmount: 0, appliedCode: null, error: "Coupon is inactive" };
  }
  if (coupon.valid_from && new Date(coupon.valid_from) > now) {
    return { discountAmount: 0, appliedCode: null, error: "Coupon is not valid yet" };
  }
  if (coupon.valid_until && new Date(coupon.valid_until) < now) {
    return { discountAmount: 0, appliedCode: null, error: "Coupon has expired" };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { discountAmount: 0, appliedCode: null, error: "Coupon usage limit reached" };
  }
  if (subtotal < coupon.min_booking_amount) {
    return {
      discountAmount: 0,
      appliedCode: null,
      error: `Minimum booking amount of ₹${coupon.min_booking_amount.toLocaleString("en-IN")} required`,
    };
  }

  let discount =
    coupon.discount_type === "percentage"
      ? (subtotal * coupon.discount_value) / 100
      : coupon.discount_value;

  if (coupon.max_discount_amount !== null) {
    discount = Math.min(discount, coupon.max_discount_amount);
  }
  discount = Math.min(discount, subtotal);
  discount = Math.round(discount * 100) / 100;

  return { discountAmount: discount, appliedCode: coupon.code };
}

export function calculateBookingPricing(input: PricingInput): PricingBreakdown {
  const weekend = isWeekendDate(input.date);

  const defaultRate =
    input.settings.default_hourly_rate > 0
      ? input.settings.default_hourly_rate
      : input.venue.base_hourly_rate;
  const weekendRate =
    input.settings.weekend_hourly_rate > 0
      ? input.settings.weekend_hourly_rate
      : input.venue.weekend_hourly_rate || defaultRate;

  const hourlyRateApplied =
    input.operatingHour?.special_hourly_rate ?? (weekend ? weekendRate : defaultRate);

  let baseAmount = 0;
  if (input.selectedPackage) {
    const extraHours = Math.max(0, input.durationHours - input.selectedPackage.duration_hours);
    baseAmount = input.selectedPackage.base_price + extraHours * hourlyRateApplied;
  } else {
    baseAmount = input.durationHours * hourlyRateApplied;
  }
  baseAmount = Math.round(baseAmount * 100) / 100;

  const selectedAddonItems: SelectedAddonItem[] = input.selectedAddons.map((addon) => {
    let computed = addon.price;
    if (addon.pricing_type === "per_hour") {
      computed = addon.price * input.durationHours;
    } else if (addon.pricing_type === "per_guest") {
      computed = addon.price * input.guestCount;
    }
    return {
      service_id: addon.id,
      name: addon.name,
      price: addon.price,
      pricing_type: addon.pricing_type,
      computed_amount: Math.round(computed * 100) / 100,
    };
  });

  const addonsAmount =
    Math.round(selectedAddonItems.reduce((sum, item) => sum + item.computed_amount, 0) * 100) / 100;
  const subtotal = Math.round((baseAmount + addonsAmount) * 100) / 100;

  const couponResult = computeCouponDiscount(input.coupon, subtotal);
  const totalAmount = Math.max(0, Math.round((subtotal - couponResult.discountAmount) * 100) / 100);
  const advancePct = Math.min(100, Math.max(0, input.settings.advance_payment_percentage));
  const advanceRequired = Math.round(((totalAmount * advancePct) / 100) * 100) / 100;

  return {
    hourlyRateApplied,
    isWeekend: weekend,
    baseAmount,
    addonsAmount,
    subtotal,
    discountAmount: couponResult.discountAmount,
    totalAmount,
    advanceRequired,
    selectedAddonItems,
    couponApplied: couponResult.appliedCode,
    couponError: couponResult.error,
  };
}

import { NextResponse } from "next/server";
import { validateCouponCode } from "@/lib/data/repository";
import { computeCouponDiscount } from "@/lib/booking/pricing";
import { couponValidateSchema } from "@/lib/booking/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = couponValidateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon input" },
        { status: 400 }
      );
    }

    const coupon = await validateCouponCode(parsed.data.code);
    if (!coupon) {
      return NextResponse.json({ error: "Coupon code not found" }, { status: 404 });
    }

    const result = computeCouponDiscount(coupon, parsed.data.subtotal);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({
      valid: true,
      code: result.appliedCode,
      discountAmount: result.discountAmount,
      description: coupon.description,
    });
  } catch {
    return NextResponse.json({ error: "Unable to validate coupon" }, { status: 500 });
  }
}

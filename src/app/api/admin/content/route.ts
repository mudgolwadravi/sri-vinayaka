import { NextResponse } from "next/server";
import { requireAdminSession, verifySameOriginRequest } from "@/lib/auth/guards";
import {
  adminAddVenueImage,
  adminDeleteVenueImage,
  adminUpsertCoupon,
  adminUpsertPackage,
  adminUpsertReview,
} from "@/lib/data/repository";
import { DEFAULT_VENUE_ID } from "@/lib/data/demo-seed";

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = (await request.json()) as {
      entity: "coupon" | "image" | "package" | "review";
      payload: Record<string, unknown>;
    };

    if (body.entity === "coupon") {
      const coupon = await adminUpsertCoupon(
        body.payload as Parameters<typeof adminUpsertCoupon>[0]
      );
      return NextResponse.json({ coupon }, { status: 201 });
    }

    if (body.entity === "image") {
      const image = await adminAddVenueImage({
        venue_id: (body.payload.venue_id as string) || DEFAULT_VENUE_ID,
        title: String(body.payload.title || "Venue Photograph"),
        category: String(body.payload.category || "venue"),
        image_url: String(body.payload.image_url || ""),
        storage_path: String(body.payload.storage_path || ""),
        alt_text: String(body.payload.alt_text || body.payload.title || "Venue photo"),
        is_featured: Boolean(body.payload.is_featured),
        display_order: Number(body.payload.display_order || 10),
      });
      return NextResponse.json({ image }, { status: 201 });
    }

    if (body.entity === "package") {
      const pkg = await adminUpsertPackage(
        body.payload as Parameters<typeof adminUpsertPackage>[0]
      );
      return NextResponse.json({ package: pkg }, { status: 201 });
    }

    if (body.entity === "review") {
      const review = await adminUpsertReview({
        venue_id: (body.payload.venue_id as string) || DEFAULT_VENUE_ID,
        booking_id: null,
        customer_id: null,
        author_name: String(body.payload.author_name || "Guest"),
        occasion: String(body.payload.occasion || "Celebration"),
        rating: Number(body.payload.rating || 5),
        comment: String(body.payload.comment || ""),
        is_published: body.payload.is_published !== false,
      });
      return NextResponse.json({ review }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported entity" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save content" },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const entity = searchParams.get("entity");
  const id = searchParams.get("id");

  if (entity === "image" && id) {
    await adminDeleteVenueImage(id);
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported delete target" }, { status: 400 });
}

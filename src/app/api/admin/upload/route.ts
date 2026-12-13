import { NextResponse } from "next/server";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import { requireAdminSession, verifySameOriginRequest } from "@/lib/auth/guards";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { adminAddVenueImage } from "@/lib/data/repository";
import { DEFAULT_VENUE_ID } from "@/lib/data/demo-seed";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const title = String(formData.get("title") || "Venue Photograph").slice(0, 120);
    const category = String(formData.get("category") || "venue").replace(/[^a-z0-9_-]/gi, "");
    const isFeatured = formData.get("isFeatured") === "true";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Image file is required" }, { status: 400 });
    }
    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only JPEG, PNG, and WebP images are supported" },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image must be 5 MB or smaller" },
        { status: 400 }
      );
    }

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const fileName = `${category || "venue"}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const admin = createAdminSupabaseClient();
    let imageUrl = "";
    let storagePath = "";

    if (admin) {
      storagePath = `gallery/${fileName}`;
      const { error: uploadErr } = await admin.storage
        .from("venue-media")
        .upload(storagePath, bytes, {
          contentType: file.type,
          upsert: false,
        });
      if (uploadErr) {
        return NextResponse.json({ error: uploadErr.message }, { status: 500 });
      }
      const { data: publicUrlData } = admin.storage
        .from("venue-media")
        .getPublicUrl(storagePath);
      imageUrl = publicUrlData.publicUrl;
    } else {
      const uploadDir = path.resolve(process.cwd(), "public", "uploads");
      await fs.mkdir(uploadDir, { recursive: true });
      const resolved = path.resolve(uploadDir, fileName);
      if (!resolved.startsWith(uploadDir + path.sep)) {
        return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
      }
      await fs.writeFile(resolved, bytes);
      imageUrl = `/uploads/${fileName}`;
      storagePath = imageUrl;
    }

    const record = await adminAddVenueImage({
      venue_id: DEFAULT_VENUE_ID,
      title,
      category: category || "venue",
      image_url: imageUrl,
      storage_path: storagePath,
      alt_text: title,
      is_featured: isFeatured,
      display_order: 20,
    });

    return NextResponse.json({ image: record }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}

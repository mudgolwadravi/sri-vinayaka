import type { Metadata } from "next";
import { PublicShell } from "@/components/layout/PublicShell";
import { GalleryFilterClient } from "@/components/gallery/GalleryFilterClient";
import { getPublicCatalog } from "@/lib/data/repository";

export const metadata: Metadata = {
  title: "Gallery",
  description:
    "Browse celebration hall photographs, birthday setups, anniversary lounges, and corporate event arrangements.",
};

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const { images, settings } = await getPublicCatalog();

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-14 md:py-20 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-medium tracking-wider uppercase text-accent">
            Venue Photography
          </p>
          <h1 className="font-display text-4xl md:text-5xl font-semibold text-foreground">
            Gallery — {settings.business_name}
          </h1>
          <p className="text-base text-muted-foreground">
            Filter photographs by celebration type or click any image to inspect full details.
          </p>
        </div>

        <GalleryFilterClient images={images} />
      </div>
    </PublicShell>
  );
}

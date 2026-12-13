"use client";

import * as React from "react";
import { X } from "lucide-react";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import type { VenueImageRecord } from "@/types/database";
import { cn } from "@/lib/utils";

interface GalleryFilterClientProps {
  images: VenueImageRecord[];
}

const filterOptions = [
  { key: "all", label: "All Photos" },
  { key: "venue", label: "Venue" },
  { key: "birthday", label: "Birthdays" },
  { key: "anniversary", label: "Anniversaries" },
  { key: "family", label: "Family" },
  { key: "corporate", label: "Business" },
];

export function GalleryFilterClient({ images }: GalleryFilterClientProps) {
  const [filter, setFilter] = React.useState("all");
  const [selected, setSelected] = React.useState<VenueImageRecord | null>(null);

  const filtered =
    filter === "all" ? images : images.filter((img) => img.category.toLowerCase() === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-secondary/70 p-1.5 w-fit">
        {filterOptions.map((opt) => (
          <button
            key={opt.key}
            type="button"
            onClick={() => setFilter(opt.key)}
            className={cn(
              "px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0",
              filter === opt.key
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No photographs added in this category yet. Upload venue photos in Admin -&gt; Content.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((img) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setSelected(img)}
              className="group text-left rounded-lg border border-border bg-card overflow-hidden transition-colors hover:border-primary"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-secondary">
                <SafeVenueImage
                  src={img.image_url}
                  alt={img.alt_text || img.title}
                  fallbackTitle={img.title}
                  className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
              </div>
              <div className="p-4 space-y-1">
                <p className="text-sm font-semibold text-foreground">{img.title}</p>
                <p className="text-xs text-muted-foreground capitalize">{img.category}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="relative max-w-4xl w-full rounded-lg bg-card overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelected(null)}
              aria-label="Close lightbox"
              className="absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
            >
              <X className="h-4 w-4" />
            </button>
            <SafeVenueImage
              src={selected.image_url}
              alt={selected.alt_text || selected.title}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-4 flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">{selected.title}</span>
              <span className="text-xs text-muted-foreground capitalize">{selected.category}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

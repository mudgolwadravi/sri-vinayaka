"use client";

import * as React from "react";
import { toast } from "sonner";
import { Trash2, Upload, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { NativeSelect } from "@/components/ui/select-native";
import { SafeVenueImage } from "@/components/layout/SafeVenueImage";
import { optimizeImageForUpload } from "@/lib/image-optimize";
import type {
  BusinessSettingsRecord,
  PackageRecord,
  ReviewRecord,
  VenueImageRecord,
} from "@/types/database";

interface AdminContentClientProps {
  initialImages: VenueImageRecord[];
  initialPackages: PackageRecord[];
  initialReviews: ReviewRecord[];
  settings: BusinessSettingsRecord;
}

export function AdminContentClient({
  initialImages,
  initialPackages,
  initialReviews,
  settings,
}: AdminContentClientProps) {
  const [images, setImages] = React.useState(initialImages);
  const [packages, setPackages] = React.useState(initialPackages);
  const [reviews, setReviews] = React.useState(initialReviews);

  const [imgTitle, setImgTitle] = React.useState("");
  const [imgCategory, setImgCategory] = React.useState("venue");
  const [imgFile, setImgFile] = React.useState<File | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const [heroTitle, setHeroTitle] = React.useState(settings.homepage_hero_title);
  const [heroSubtitle, setHeroSubtitle] = React.useState(settings.homepage_hero_subtitle);
  const [aboutExcerpt, setAboutExcerpt] = React.useState(settings.homepage_about_excerpt);

  const [revAuthor, setRevAuthor] = React.useState("");
  const [revOccasion, setRevOccasion] = React.useState("");
  const [revComment, setRevComment] = React.useState("");

  const [pkgName, setPkgName] = React.useState("");
  const [pkgSummary, setPkgSummary] = React.useState("");
  const [pkgPrice, setPkgPrice] = React.useState(5000);
  const [pkgHours, setPkgHours] = React.useState(3);
  const [pkgGuests, setPkgGuests] = React.useState(40);

  const handleUploadImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgFile) {
      toast.error("Choose an image file to upload");
      return;
    }
    setUploading(true);
    try {
      const optimized = await optimizeImageForUpload(imgFile);
      const fd = new FormData();
      fd.append("file", optimized);
      fd.append("title", imgTitle.trim() || "Venue Photograph");
      fd.append("category", imgCategory);
      fd.append("isFeatured", "true");

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Upload failed");
        return;
      }
      setImages((prev) => [...prev, json.image as VenueImageRecord]);
      setImgTitle("");
      setImgFile(null);
      toast.success("Image optimized and uploaded");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteImage = async (id: string) => {
    const res = await fetch(`/api/admin/content?entity=image&id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setImages((prev) => prev.filter((img) => img.id !== id));
      toast.success("Image removed from gallery");
    }
  };

  const handleSaveHomepageCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        homepage_hero_title: heroTitle,
        homepage_hero_subtitle: heroSubtitle,
        homepage_about_excerpt: aboutExcerpt,
      }),
    });
    if (res.ok) {
      toast.success("Homepage content updated");
    } else {
      toast.error("Could not update homepage content");
    }
  };

  const handleAddPackage = async (e: React.FormEvent) => {
    e.preventDefault();
    const slug = pkgName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const res = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "package",
        payload: {
          category_id: null,
          name: pkgName.trim(),
          slug: `${slug}-${Date.now().toString().slice(-4)}`,
          summary: pkgSummary.trim(),
          description: pkgSummary.trim(),
          base_price: pkgPrice,
          duration_hours: pkgHours,
          max_guests: pkgGuests,
          cover_image_url: "/images/venue-hero-banquet.jpg",
          highlights: [`${pkgHours} Hours Exclusive Access`, `Up to ${pkgGuests} Guests`],
          is_featured: true,
          is_active: true,
          display_order: packages.length + 1,
        },
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setPackages((prev) => [...prev, json.package as PackageRecord]);
      setPkgName("");
      setPkgSummary("");
      toast.success("Package added");
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/content", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "review",
        payload: {
          author_name: revAuthor.trim(),
          occasion: revOccasion.trim(),
          comment: revComment.trim(),
          rating: 5,
          is_published: true,
        },
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setReviews((prev) => [json.review as ReviewRecord, ...prev]);
      setRevAuthor("");
      setRevOccasion("");
      setRevComment("");
      toast.success("Testimonial published");
    }
  };

  return (
    <div className="space-y-12">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Venue Media, Packages & Homepage Content
        </h1>
        <p className="text-sm text-muted-foreground">
          Upload optimized photographs to Supabase Storage, edit homepage copy, and manage packages
          and guest testimonials.
        </p>
      </div>

      {/* Photo Upload */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-6">
        <h2 className="font-display text-2xl font-semibold text-foreground">
          Upload & Manage Venue Gallery
        </h2>
        <form onSubmit={handleUploadImage} className="grid gap-4 sm:grid-cols-4 items-end">
          <div className="space-y-1.5">
            <Label>Photo Title</Label>
            <Input
              value={imgTitle}
              onChange={(e) => setImgTitle(e.target.value)}
              placeholder="Floral Stage Setup"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <NativeSelect value={imgCategory} onChange={(e) => setImgCategory(e.target.value)}>
              <option value="venue">Venue</option>
              <option value="birthday">Birthday</option>
              <option value="anniversary">Anniversary</option>
              <option value="family">Family</option>
              <option value="corporate">Business</option>
            </NativeSelect>
          </div>
          <div className="space-y-1.5">
            <Label>Image File (Auto-compressed WebP)</Label>
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setImgFile(e.target.files?.[0] || null)}
              required
            />
          </div>
          <Button type="submit" disabled={uploading}>
            <Upload className="mr-1.5 h-4 w-4" />
            {uploading ? "Uploading..." : "Upload Photo"}
          </Button>
        </form>

        <div className="grid gap-4 sm:grid-cols-3">
          {images.map((img) => (
            <div key={img.id} className="rounded-md border border-border overflow-hidden bg-background">
              <div className="aspect-[4/3] bg-secondary">
                <SafeVenueImage src={img.image_url} alt={img.title} className="h-full w-full" />
              </div>
              <div className="p-3 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-medium text-foreground">{img.title}</p>
                  <p className="text-muted-foreground capitalize">{img.category}</p>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => void handleDeleteImage(img.id)}
                  aria-label="Delete image"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Homepage Copy */}
      <form
        onSubmit={handleSaveHomepageCopy}
        className="rounded-lg border border-border bg-card p-6 space-y-4"
      >
        <h2 className="font-display text-2xl font-semibold text-foreground">Homepage Content</h2>
        <div className="space-y-1.5">
          <Label>Hero Headline</Label>
          <Input value={heroTitle} onChange={(e) => setHeroTitle(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label>Hero Subtitle</Label>
          <Textarea
            value={heroSubtitle}
            onChange={(e) => setHeroSubtitle(e.target.value)}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label>About Venue Summary</Label>
          <Textarea
            value={aboutExcerpt}
            onChange={(e) => setAboutExcerpt(e.target.value)}
            required
          />
        </div>
        <Button type="submit">Save Homepage Copy</Button>
      </form>

      {/* Packages */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-5">
        <h2 className="font-display text-2xl font-semibold text-foreground">Packages</h2>
        <form onSubmit={handleAddPackage} className="grid gap-4 sm:grid-cols-5 items-end">
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Package Name</Label>
            <Input value={pkgName} onChange={(e) => setPkgName(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Price (₹)</Label>
            <Input
              type="number"
              min={0}
              value={pkgPrice}
              onChange={(e) => setPkgPrice(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Hours</Label>
            <Input
              type="number"
              min={1}
              value={pkgHours}
              onChange={(e) => setPkgHours(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label>Max Guests</Label>
            <Input
              type="number"
              min={1}
              value={pkgGuests}
              onChange={(e) => setPkgGuests(Number(e.target.value))}
              required
            />
          </div>
          <div className="space-y-1.5 sm:col-span-4">
            <Label>Summary</Label>
            <Input value={pkgSummary} onChange={(e) => setPkgSummary(e.target.value)} required />
          </div>
          <Button type="submit">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Package
          </Button>
        </form>
        <div className="divide-y divide-border border-t border-border text-sm">
          {packages.map((p) => (
            <div key={p.id} className="py-3 flex items-center justify-between">
              <div>
                <p className="font-medium">{p.name}</p>
                <p className="text-xs text-muted-foreground">{p.summary}</p>
              </div>
              <span className="font-mono tabular-nums">
                ₹{p.base_price.toLocaleString("en-IN")} · {p.duration_hours}h
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="rounded-lg border border-border bg-card p-6 space-y-5">
        <h2 className="font-display text-2xl font-semibold text-foreground">Guest Testimonials</h2>
        <form onSubmit={handleAddReview} className="grid gap-4 sm:grid-cols-3 items-end">
          <div className="space-y-1.5">
            <Label>Guest Name</Label>
            <Input value={revAuthor} onChange={(e) => setRevAuthor(e.target.value)} required />
          </div>
          <div className="space-y-1.5">
            <Label>Occasion</Label>
            <Input value={revOccasion} onChange={(e) => setRevOccasion(e.target.value)} required />
          </div>
          <Button type="submit">
            <Plus className="mr-1.5 h-4 w-4" />
            Publish Testimonial
          </Button>
          <div className="space-y-1.5 sm:col-span-3">
            <Label>Comment</Label>
            <Textarea value={revComment} onChange={(e) => setRevComment(e.target.value)} required />
          </div>
        </form>
        <div className="divide-y divide-border border-t border-border text-sm">
          {reviews.map((r) => (
            <div key={r.id} className="py-3">
              <p className="font-medium">
                {r.author_name} · <span className="text-muted-foreground">{r.occasion}</span>
              </p>
              <p className="text-xs text-muted-foreground mt-1">{r.comment}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

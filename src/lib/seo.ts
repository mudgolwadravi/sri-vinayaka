import type { BusinessSettingsRecord, VenueRecord } from "@/types/database";
import { getAppUrl } from "@/lib/supabase/env";

export function buildLocalBusinessJsonLd(
  settings: BusinessSettingsRecord,
  venue: VenueRecord
): Record<string, unknown> {
  const url = getAppUrl();
  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "EventVenue",
    name: settings.business_name,
    description: settings.homepage_about_excerpt || venue.description,
    url,
    maximumAttendeeCapacity: venue.capacity,
    sameAs: settings.instagram_url ? [settings.instagram_url] : [],
  };

  if (settings.address && !settings.address.toLowerCase().includes("configure")) {
    data.address = {
      "@type": "PostalAddress",
      streetAddress: settings.address,
    };
  }

  if (settings.phone) {
    data.telephone = settings.phone;
  }

  if (settings.email) {
    data.email = settings.email;
  }

  return data;
}

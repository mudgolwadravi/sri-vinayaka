import type {
  BlockedSlotRecord,
  BookingRecord,
  BusinessSettingsRecord,
  CelebrationCategoryRecord,
  CouponRecord,
  NotificationRecord,
  OperatingHourRecord,
  PackageRecord,
  PackageServiceRecord,
  PaymentRecord,
  ReviewRecord,
  TemporaryReservationRecord,
  UserRecord,
  VenueImageRecord,
  VenueRecord,
} from "@/types/database";

export const DEFAULT_VENUE_ID = "11111111-1111-4111-8111-111111111111";

export function createInitialBusinessSettings(): BusinessSettingsRecord {
  return {
    id: 1,
    business_name: "Sri Vinayaka All Celebrations",
    logo_url: "",
    address: "Configure your venue street address in Admin Settings",
    phone: "",
    whatsapp_number: "",
    email: "",
    instagram_url: "https://www.instagram.com/sri_vinayaka_all_celebrations_/",
    google_maps_url: "",
    default_hourly_rate: 2000,
    weekend_hourly_rate: 2500,
    min_duration_hours: 1,
    max_duration_hours: 12,
    slot_step_minutes: 60,
    buffer_minutes: 30,
    advance_payment_percentage: 30,
    upi_id: "",
    upi_payee_name: "Sri Vinayaka All Celebrations",
    allow_guest_booking: true,
    cancellation_policy:
      "Configure your official cancellation and rescheduling terms inside Admin -> Settings.",
    privacy_policy:
      "Configure your official privacy policy inside Admin -> Settings.",
    terms_and_conditions:
      "Configure your official venue terms and conditions inside Admin -> Settings.",
    homepage_hero_title: "Private Celebrations, Crafted by the Hour",
    homepage_hero_subtitle:
      "An intimate, thoughtfully designed venue for birthdays, anniversaries, family milestones, private parties, and executive meetups.",
    homepage_about_excerpt:
      "Sri Vinayaka All Celebrations offers flexible hourly venue bookings with customizable decor, acoustic comfort, and attentive hospitality.",
    faqs: [
      {
        question: "How do hourly bookings work?",
        answer:
          "Choose your celebration type, date, starting time, and total hours needed. A turnaround buffer is reserved automatically between events.",
      },
      {
        question: "How do I pay for my reservation?",
        answer:
          "You can choose Pay at Venue or Manual UPI during checkout. Once a UPI reference is submitted, our team verifies it and confirms your booking.",
      },
      {
        question: "Can I customize decorations or add extra hours?",
        answer:
          "Yes. Select optional add-on services during checkout or reach out via WhatsApp for custom arrangements.",
      },
    ],
  };
}

export function createInitialVenue(): VenueRecord {
  return {
    id: DEFAULT_VENUE_ID,
    name: "Main Celebration Hall",
    slug: "main-celebration-hall",
    tagline: "Versatile private event hall with flexible seating and ambient lighting",
    description:
      "Update this venue description, capacity, and included facilities in Admin -> Settings.",
    capacity: 60,
    area_sqft: 1800,
    base_hourly_rate: 2000,
    weekend_hourly_rate: 2500,
    facilities: [
      "Air-Conditioned Hall",
      "Flexible Seating Layout",
      "Ambient Lighting",
      "Audio System",
      "Cake & Gift Display Table",
      "Private Restrooms",
    ],
    address: "Configure venue address in Admin Settings",
    is_active: true,
  };
}

export function createInitialOperatingHours(): OperatingHourRecord[] {
  return [0, 1, 2, 3, 4, 5, 6].map((day) => ({
    id: `oh-${day}`,
    venue_id: DEFAULT_VENUE_ID,
    day_of_week: day,
    is_open: true,
    open_time: "09:00:00",
    close_time: "22:00:00",
    special_hourly_rate: null,
  }));
}

export function createInitialCategories(): CelebrationCategoryRecord[] {
  return [
    {
      id: "22222222-2222-4222-8222-222222222201",
      name: "Birthday Celebrations",
      slug: "birthday-celebrations",
      summary: "Private hourly setups for milestone birthdays and intimate cake-cutting gatherings.",
      description:
        "Flexible layouts for kids, milestone adults, and surprise family birthday parties.",
      ideal_guest_count: "10–50 guests",
      cover_image_url: "/images/celebration-birthday-decor.jpg",
      display_order: 1,
      is_active: true,
    },
    {
      id: "22222222-2222-4222-8222-222222222202",
      name: "Anniversary Celebrations",
      slug: "anniversary-celebrations",
      summary: "Warm candlelit lounges and floral backdrops tailored for couples and families.",
      description: "Celebrate silver, golden, or first anniversaries in complete privacy.",
      ideal_guest_count: "2–40 guests",
      cover_image_url: "/images/celebration-anniversary-lounge.jpg",
      display_order: 2,
      is_active: true,
    },
    {
      id: "22222222-2222-4222-8222-222222222203",
      name: "Family Gatherings",
      slug: "family-gatherings",
      summary: "Spacious seating for naming ceremonies, reunions, and traditional family get-togethers.",
      description:
        "Round banquet arrangements and welcoming hospitality for multi-generational events.",
      ideal_guest_count: "15–60 guests",
      cover_image_url: "/images/celebration-family-gathering.jpg",
      display_order: 3,
      is_active: true,
    },
    {
      id: "22222222-2222-4222-8222-222222222204",
      name: "Friends Meetups",
      slug: "friends-meetups",
      summary: "Private space for college reunions, farewells, and weekend hangouts.",
      description: "Music-ready private hall with lounge clusters and refreshment space.",
      ideal_guest_count: "10–40 guests",
      cover_image_url: "/images/venue-stage-interior.jpg",
      display_order: 4,
      is_active: true,
    },
    {
      id: "22222222-2222-4222-8222-222222222205",
      name: "Private Parties",
      slug: "private-parties",
      summary: "Curated evening celebrations, bridal showers, and milestone toasts.",
      description: "Dedicated hourly exclusivity with customizable lighting and stage backdrop.",
      ideal_guest_count: "15–50 guests",
      cover_image_url: "/images/venue-hero-banquet.jpg",
      display_order: 5,
      is_active: true,
    },
    {
      id: "22222222-2222-4222-8222-222222222206",
      name: "Business Meetings",
      slug: "business-meetings",
      summary: "Focused offsites, team workshops, and executive presentations.",
      description: "Clean boardroom or theatre seating with quiet acoustics and hospitality counter.",
      ideal_guest_count: "8–45 guests",
      cover_image_url: "/images/celebration-corporate-meetup.jpg",
      display_order: 6,
      is_active: true,
    },
  ];
}

export function createInitialPackages(): PackageRecord[] {
  return [
    {
      id: "33333333-3333-4333-8333-333333333301",
      category_id: "22222222-2222-4222-8222-222222222202",
      name: "Intimate Hourly Celebration (Sample)",
      slug: "intimate-hourly",
      summary: "Private hall booking with standard seating, lighting, and sound setup.",
      description:
        "Sample package — adjust pricing, duration, and inclusions in Admin -> Content.",
      base_price: 4000,
      duration_hours: 2,
      max_guests: 25,
      cover_image_url: "/images/celebration-anniversary-lounge.jpg",
      highlights: [
        "2 Hours Exclusive Access",
        "Standard Seating & Tables",
        "Ambient Lighting & Audio",
        "30-Min Turnaround Support",
      ],
      is_featured: true,
      is_active: true,
      display_order: 1,
    },
    {
      id: "33333333-3333-4333-8333-333333333302",
      category_id: "22222222-2222-4222-8222-222222222201",
      name: "Signature Milestone Package (Sample)",
      slug: "signature-milestone",
      summary: "Extended 3-hour venue access with stage backdrop and dining table arrangement.",
      description:
        "Sample package — adjust pricing, duration, and inclusions in Admin -> Content.",
      base_price: 7500,
      duration_hours: 3,
      max_guests: 50,
      cover_image_url: "/images/celebration-birthday-decor.jpg",
      highlights: [
        "3 Hours Exclusive Access",
        "Stage Floral/Balloon Frame",
        "Cake Pedestal & Gift Table",
        "Dedicated Hospitality Host",
      ],
      is_featured: true,
      is_active: true,
      display_order: 2,
    },
    {
      id: "33333333-3333-4333-8333-333333333303",
      category_id: "22222222-2222-4222-8222-222222222206",
      name: "Executive Meetup Half-Day (Sample)",
      slug: "executive-meetup",
      summary: "4-hour private corporate session with presentation layout and coffee counter.",
      description:
        "Sample package — adjust pricing, duration, and inclusions in Admin -> Content.",
      base_price: 8500,
      duration_hours: 4,
      max_guests: 40,
      cover_image_url: "/images/celebration-corporate-meetup.jpg",
      highlights: [
        "4 Hours Private Access",
        "Conference / Theatre Seating",
        "AV & Audio Readiness",
        "Tea & Coffee Counter Space",
      ],
      is_featured: false,
      is_active: true,
      display_order: 3,
    },
  ];
}

export function createInitialPackageServices(): PackageServiceRecord[] {
  return [
    {
      id: "44444444-4444-4444-8444-444444444401",
      package_id: null,
      name: "Custom Theme Balloon & Floral Arch (Sample)",
      description: "Sample add-on service — update pricing in Admin.",
      price: 1500,
      pricing_type: "flat",
      is_optional: true,
      is_active: true,
    },
    {
      id: "44444444-4444-4444-8444-444444444402",
      package_id: null,
      name: "Additional Audio & Mic Kit (Sample)",
      description: "Sample add-on service — update pricing in Admin.",
      price: 500,
      pricing_type: "flat",
      is_optional: true,
      is_active: true,
    },
    {
      id: "44444444-4444-4444-8444-444444444403",
      package_id: null,
      name: "Extended Cleaning & Refreshment Setup (Sample)",
      description: "Sample add-on service — update pricing in Admin.",
      price: 750,
      pricing_type: "flat",
      is_optional: true,
      is_active: true,
    },
  ];
}

export function createInitialImages(): VenueImageRecord[] {
  return [
    {
      id: "55555555-5555-4555-8555-555555555501",
      venue_id: DEFAULT_VENUE_ID,
      title: "Grand Celebration Hall",
      category: "venue",
      image_url: "/images/venue-hero-banquet.jpg",
      storage_path: "",
      alt_text: "Sri Vinayaka All Celebrations main banquet hall with floral arch and emerald seating",
      is_featured: true,
      display_order: 1,
    },
    {
      id: "55555555-5555-4555-8555-555555555502",
      venue_id: DEFAULT_VENUE_ID,
      title: "Birthday Balloon & Cake Lounge",
      category: "birthday",
      image_url: "/images/celebration-birthday-decor.jpg",
      storage_path: "",
      alt_text: "Birthday celebration arch and cake table styling",
      is_featured: true,
      display_order: 2,
    },
    {
      id: "55555555-5555-4555-8555-555555555503",
      venue_id: DEFAULT_VENUE_ID,
      title: "Candlelit Anniversary Setup",
      category: "anniversary",
      image_url: "/images/celebration-anniversary-lounge.jpg",
      storage_path: "",
      alt_text: "Private anniversary dining table with brass candles and floral centerpiece",
      is_featured: true,
      display_order: 3,
    },
    {
      id: "55555555-5555-4555-8555-555555555504",
      venue_id: DEFAULT_VENUE_ID,
      title: "Family Banquet Arrangement",
      category: "family",
      image_url: "/images/celebration-family-gathering.jpg",
      storage_path: "",
      alt_text: "Round table banquet seating for family celebrations",
      is_featured: true,
      display_order: 4,
    },
    {
      id: "55555555-5555-4555-8555-555555555505",
      venue_id: DEFAULT_VENUE_ID,
      title: "Executive Meeting Room",
      category: "corporate",
      image_url: "/images/celebration-corporate-meetup.jpg",
      storage_path: "",
      alt_text: "Business workshop conference table and coffee station",
      is_featured: false,
      display_order: 5,
    },
    {
      id: "55555555-5555-4555-8555-555555555506",
      venue_id: DEFAULT_VENUE_ID,
      title: "Stage & Acoustic Gallery",
      category: "venue",
      image_url: "/images/venue-stage-interior.jpg",
      storage_path: "",
      alt_text: "Architectural stage backdrop with floral frame and wide floor space",
      is_featured: false,
      display_order: 6,
    },
  ];
}

export function createInitialReviews(): ReviewRecord[] {
  return [
    {
      id: "66666666-6666-4666-8666-666666666601",
      venue_id: DEFAULT_VENUE_ID,
      booking_id: null,
      customer_id: null,
      author_name: "Ananya & Karthik R.",
      occasion: "Anniversary Dinner",
      rating: 5,
      comment:
        "Calm, private, and spotless. Booking three hours online was effortless and the staff had the lighting ready before we arrived.",
      is_published: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "66666666-6666-4666-8666-666666666602",
      venue_id: DEFAULT_VENUE_ID,
      booking_id: null,
      customer_id: null,
      author_name: "Prashanth M.",
      occasion: "Family Milestone Birthday",
      rating: 5,
      comment:
        "Ideal size for 40 relatives. Clear hourly pricing with no hidden charges and plenty of space for cake cutting and dinner.",
      is_published: true,
      created_at: new Date().toISOString(),
    },
    {
      id: "66666666-6666-4666-8666-666666666603",
      venue_id: DEFAULT_VENUE_ID,
      booking_id: null,
      customer_id: null,
      author_name: "Divya S.",
      occasion: "Team Offsite Meetup",
      rating: 5,
      comment:
        "Quiet acoustics, neat seating, and smooth coordination from enquiry through wrap-up.",
      is_published: true,
      created_at: new Date().toISOString(),
    },
  ];
}

export function createInitialCoupons(): CouponRecord[] {
  return [
    {
      id: "77777777-7777-4777-8777-777777777701",
      code: "CELEBRATE10",
      description: "Sample 10% celebration discount (edit or disable in Admin)",
      discount_type: "percentage",
      discount_value: 10,
      min_booking_amount: 3000,
      max_discount_amount: 2000,
      valid_from: null,
      valid_until: null,
      usage_limit: null,
      used_count: 0,
      is_active: true,
    },
  ];
}

export interface MemoryDatabaseState {
  settings: BusinessSettingsRecord;
  venue: VenueRecord;
  operatingHours: OperatingHourRecord[];
  blockedSlots: BlockedSlotRecord[];
  categories: CelebrationCategoryRecord[];
  packages: PackageRecord[];
  packageServices: PackageServiceRecord[];
  images: VenueImageRecord[];
  reviews: ReviewRecord[];
  coupons: CouponRecord[];
  bookings: BookingRecord[];
  reservations: TemporaryReservationRecord[];
  payments: PaymentRecord[];
  notifications: NotificationRecord[];
  users: UserRecord[];
}

export function createInitialMemoryState(): MemoryDatabaseState {
  return {
    settings: createInitialBusinessSettings(),
    venue: createInitialVenue(),
    operatingHours: createInitialOperatingHours(),
    blockedSlots: [],
    categories: createInitialCategories(),
    packages: createInitialPackages(),
    packageServices: createInitialPackageServices(),
    images: createInitialImages(),
    reviews: createInitialReviews(),
    coupons: createInitialCoupons(),
    bookings: [],
    reservations: [],
    payments: [],
    notifications: [],
    users: [],
  };
}

import { describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";

const hasLiveSupabase = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-ref")
);

describe.skipIf(!hasLiveSupabase)("Supabase PostgreSQL RPC concurrency integration", () => {
  it("prevents simultaneous overlapping RPC bookings in PostgreSQL", async () => {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { persistSession: false } }
    );

    const { data: venue } = await admin.from("venues").select("id").limit(1).single();
    expect(venue?.id).toBeTruthy();

    const future = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);
    const s1 = `${future}T10:00:00+05:30`;
    const e1 = `${future}T12:00:00+05:30`;
    const s2 = `${future}T11:00:00+05:30`;
    const e2 = `${future}T13:00:00+05:30`;

    const [r1, r2] = await Promise.all([
      admin.rpc("create_booking_atomic", {
        p_venue_id: venue!.id,
        p_customer_id: null,
        p_category_id: null,
        p_package_id: null,
        p_customer_name: "PG Test A",
        p_customer_email: "pga@example.com",
        p_customer_phone: "+919800000101",
        p_guest_count: 20,
        p_booking_date: future,
        p_start_at: s1,
        p_end_at: e1,
        p_duration_hours: 2,
        p_buffer_minutes: 30,
        p_selected_addons: [],
        p_coupon_code: null,
        p_base_amount: 4000,
        p_addons_amount: 0,
        p_discount_amount: 0,
        p_total_amount: 4000,
        p_advance_required: 1200,
        p_payment_method: "pay_at_venue",
        p_source: "online",
        p_notes: "Integration test A",
        p_idempotency_key: `pg-test-a-${Date.now()}`,
      }),
      admin.rpc("create_booking_atomic", {
        p_venue_id: venue!.id,
        p_customer_id: null,
        p_category_id: null,
        p_package_id: null,
        p_customer_name: "PG Test B",
        p_customer_email: "pgb@example.com",
        p_customer_phone: "+919800000102",
        p_guest_count: 20,
        p_booking_date: future,
        p_start_at: s2,
        p_end_at: e2,
        p_duration_hours: 2,
        p_buffer_minutes: 30,
        p_selected_addons: [],
        p_coupon_code: null,
        p_base_amount: 4000,
        p_addons_amount: 0,
        p_discount_amount: 0,
        p_total_amount: 4000,
        p_advance_required: 1200,
        p_payment_method: "pay_at_venue",
        p_source: "online",
        p_notes: "Integration test B",
        p_idempotency_key: `pg-test-b-${Date.now()}`,
      }),
    ]);

    const successes = [r1, r2].filter((r) => !r.error);
    const failures = [r1, r2].filter((r) => r.error);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
  });
});

import Link from "next/link";
import { getAdminOverviewData, isLiveDatabaseConnected } from "@/lib/data/repository";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const data = await getAdminOverviewData();
  const todayStr = new Date().toISOString().slice(0, 10);

  const totalBookings = data.bookings.length;
  const todaysBookings = data.bookings.filter((b) => b.booking_date === todayStr).length;
  const upcomingBookings = data.bookings.filter(
    (b) => b.booking_date >= todayStr && (b.status === "pending" || b.status === "confirmed")
  ).length;
  const pendingBookings = data.bookings.filter((b) => b.status === "pending").length;
  const confirmedBookings = data.bookings.filter((b) => b.status === "confirmed").length;
  const cancelledBookings = data.bookings.filter((b) => b.status === "cancelled").length;

  const grossBooked = data.bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + Number(b.total_amount), 0);
  const collectedRevenue = data.bookings
    .filter((b) => b.status !== "cancelled")
    .reduce((sum, b) => sum + Number(b.paid_amount), 0);
  const pendingVerifications = data.payments.filter(
    (p) => p.status === "pending_verification"
  ).length;

  const metrics = [
    { label: "Total Bookings", value: totalBookings },
    { label: "Today's Bookings", value: todaysBookings },
    { label: "Upcoming Active", value: upcomingBookings },
    { label: "Pending Review", value: pendingBookings },
    { label: "Confirmed", value: confirmedBookings },
    { label: "Cancelled", value: cancelledBookings },
    { label: "Collected Revenue", value: `₹${collectedRevenue.toLocaleString("en-IN")}` },
    { label: "Gross Booked Value", value: `₹${grossBooked.toLocaleString("en-IN")}` },
  ];

  return (
    <div className="space-y-8">
      {!isLiveDatabaseConnected() && (
        <div className="rounded-lg border border-border bg-secondary/50 p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
          <span className="text-muted-foreground">
            Running in preview memory mode. Connect Supabase credentials in <code>.env.local</code>{" "}
            and Vercel environment variables for persistent PostgreSQL storage.
          </span>
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/settings">Configure Settings</Link>
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((m) => (
          <div key={m.label} className="rounded-lg border border-border bg-card p-5 space-y-1">
            <p className="text-xs text-muted-foreground">{m.label}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-foreground">
              {m.value}
            </p>
          </div>
        ))}
      </div>

      {pendingVerifications > 0 && (
        <div className="rounded-lg border border-amber-700/30 bg-amber-50 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-950">
              {pendingVerifications} UPI Payment{pendingVerifications > 1 ? "s" : ""} Awaiting
              Verification
            </p>
            <p className="text-xs text-amber-900">
              Confirm receipt in your bank/UPI app before approving.
            </p>
          </div>
          <Button asChild size="sm">
            <Link href="/admin/bookings">Verify Payments</Link>
          </Button>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-foreground">Recent Bookings</h2>
          <Link href="/admin/bookings" className="text-xs font-medium text-primary hover:underline">
            View all bookings →
          </Link>
        </div>

        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Reference</th>
                <th className="px-4 py-3 text-left font-medium">Customer</th>
                <th className="px-4 py-3 text-left font-medium">Date & Hours</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Payment</th>
                <th className="px-4 py-3 text-right font-medium">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                    No bookings recorded yet. Create a manual booking or book from the customer
                    site.
                  </td>
                </tr>
              ) : (
                data.bookings.slice(0, 8).map((b) => (
                  <tr key={b.id} className="hover:bg-secondary/20">
                    <td className="px-4 py-3 font-mono text-xs font-medium">{b.booking_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-foreground">{b.customer_name}</p>
                      <p className="text-xs text-muted-foreground">{b.customer_phone}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {b.booking_date} · {b.duration_hours}h
                    </td>
                    <td className="px-4 py-3 capitalize text-xs">{b.status}</td>
                    <td className="px-4 py-3 capitalize text-xs">
                      {b.payment_status.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      ₹{b.total_amount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

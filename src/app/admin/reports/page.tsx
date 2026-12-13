import { Download } from "lucide-react";
import { getAdminOverviewData } from "@/lib/data/repository";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  const data = await getAdminOverviewData();
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);
  const yearPrefix = todayStr.slice(0, 4);

  const activeBookings = data.bookings.filter((b) => b.status !== "cancelled");
  const dailyBookings = activeBookings.filter((b) => b.booking_date === todayStr);
  const monthlyBookings = activeBookings.filter((b) => b.booking_date.startsWith(monthPrefix));
  const yearlyBookings = activeBookings.filter((b) => b.booking_date.startsWith(yearPrefix));

  const sumPaid = (list: typeof activeBookings) =>
    list.reduce((acc, item) => acc + Number(item.paid_amount), 0);
  const sumBooked = (list: typeof activeBookings) =>
    list.reduce((acc, item) => acc + Number(item.total_amount), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Revenue & Booking Reports
          </h1>
          <p className="text-sm text-muted-foreground">
            Daily, monthly, and yearly booking summaries with full CSV export.
          </p>
        </div>

        <Button asChild>
          <a href="/api/admin/reports/csv">
            <Download className="mr-2 h-4 w-4" />
            Export Bookings CSV
          </a>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-5 space-y-2">
          <p className="text-xs text-muted-foreground">Today ({todayStr})</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">
            {dailyBookings.length} bookings
          </p>
          <p className="text-xs text-muted-foreground font-mono tabular-nums">
            Booked ₹{sumBooked(dailyBookings).toLocaleString("en-IN")} · Collected ₹
            {sumPaid(dailyBookings).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 space-y-2">
          <p className="text-xs text-muted-foreground">This Month ({monthPrefix})</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">
            {monthlyBookings.length} bookings
          </p>
          <p className="text-xs text-muted-foreground font-mono tabular-nums">
            Booked ₹{sumBooked(monthlyBookings).toLocaleString("en-IN")} · Collected ₹
            {sumPaid(monthlyBookings).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 space-y-2">
          <p className="text-xs text-muted-foreground">This Year ({yearPrefix})</p>
          <p className="font-mono text-2xl font-semibold tabular-nums">
            {yearlyBookings.length} bookings
          </p>
          <p className="text-xs text-muted-foreground font-mono tabular-nums">
            Booked ₹{sumBooked(yearlyBookings).toLocaleString("en-IN")} · Collected ₹
            {sumPaid(yearlyBookings).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-foreground">Payment Ledger</h2>
        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 text-left font-medium">Reference</th>
                <th className="px-4 py-3 text-left font-medium">Method</th>
                <th className="px-4 py-3 text-left font-medium">Transaction ID</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                    No payment records logged yet.
                  </td>
                </tr>
              ) : (
                data.payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-mono text-xs">{p.payment_reference}</td>
                    <td className="px-4 py-3 capitalize text-xs">
                      {p.provider.replace(/_/g, " ")} ({p.payment_type})
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.transaction_id || "—"}</td>
                    <td className="px-4 py-3 capitalize text-xs">
                      {p.status.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      ₹{p.amount.toLocaleString("en-IN")}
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

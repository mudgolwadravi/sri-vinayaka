import { getAdminOverviewData } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const data = await getAdminOverviewData();

  const customerMap = new Map<
    string,
    { name: string; email: string; phone: string; bookingsCount: number; totalSpent: number }
  >();

  for (const u of data.users) {
    customerMap.set(u.email.toLowerCase(), {
      name: u.full_name || u.email,
      email: u.email,
      phone: u.phone || "—",
      bookingsCount: 0,
      totalSpent: 0,
    });
  }

  for (const b of data.bookings) {
    const key = b.customer_email.toLowerCase();
    const existing = customerMap.get(key) || {
      name: b.customer_name,
      email: b.customer_email,
      phone: b.customer_phone,
      bookingsCount: 0,
      totalSpent: 0,
    };
    existing.bookingsCount += 1;
    if (b.status !== "cancelled") {
      existing.totalSpent += Number(b.total_amount);
    }
    customerMap.set(key, existing);
  }

  const customers = Array.from(customerMap.values());

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-3xl font-semibold text-foreground">Customer Directory</h1>
        <p className="text-sm text-muted-foreground">
          Registered users and guests who have submitted venue reservations.
        </p>
      </div>

      <div className="rounded-lg border border-border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 text-left font-medium">Customer</th>
              <th className="px-4 py-3 text-left font-medium">Email</th>
              <th className="px-4 py-3 text-left font-medium">Phone</th>
              <th className="px-4 py-3 text-right font-medium">Bookings</th>
              <th className="px-4 py-3 text-right font-medium">Total Value</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No customers recorded yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.email} className="hover:bg-secondary/20">
                  <td className="px-4 py-3 font-medium text-foreground">{c.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.email}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">{c.phone}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {c.bookingsCount}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    ₹{c.totalSpent.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

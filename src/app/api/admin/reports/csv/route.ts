import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth/guards";
import { getAdminOverviewData } from "@/lib/data/repository";

function csvCell(value: string | number | null | undefined): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const data = await getAdminOverviewData();
  const header = [
    "Booking Code",
    "Date",
    "Start",
    "End",
    "Duration (hrs)",
    "Customer Name",
    "Customer Email",
    "Customer Phone",
    "Guests",
    "Total (INR)",
    "Paid (INR)",
    "Status",
    "Payment Method",
    "Payment Status",
    "Source",
  ].join(",");

  const rows = data.bookings.map((b) =>
    [
      csvCell(b.booking_code),
      csvCell(b.booking_date),
      csvCell(b.start_at),
      csvCell(b.end_at),
      csvCell(b.duration_hours),
      csvCell(b.customer_name),
      csvCell(b.customer_email),
      csvCell(b.customer_phone),
      csvCell(b.guest_count),
      csvCell(b.total_amount),
      csvCell(b.paid_amount),
      csvCell(b.status),
      csvCell(b.payment_method),
      csvCell(b.payment_status),
      csvCell(b.source),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");
  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="svac-bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}

import { filters } from "@/schemas/admin";
import { csvRow } from "@/lib/admin";
import { adminSession } from "@/server/queries/settings";
import { audited, orderRows } from "@/server/queries/owner";
export async function GET(request: Request) {
  const db = await adminSession();
  if (!db) return new Response(null, { status: 403 });
  const f = filters.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  await audited(db, "orders.export");
  const encoder = new TextEncoder();
  let offset = 0;
  const stream = new ReadableStream({
    async pull(controller) {
      if (!offset)
        controller.enqueue(
          encoder.encode(
            "\uFEFF" +
              csvRow([
                "Order ID",
                "Created UTC",
                "Customer",
                "Email",
                "Units",
                "Order status",
                "Payment status",
                "Total (minor units)",
                "Currency",
                "Tracking number",
              ]),
          ),
        );
      const { rows, total } = await orderRows(db, f, offset, 500);
      controller.enqueue(
        encoder.encode(
          rows
            .map((r) =>
              csvRow([
                r.id,
                r.created_at,
                r.customer,
                r.email,
                r.units,
                r.status,
                r.payment,
                r.total,
                r.currency,
                r.tracking_number,
              ]),
            )
            .join(""),
        ),
      );
      offset += rows.length;
      if (offset >= total || !rows.length) controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fabrique-orders.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}

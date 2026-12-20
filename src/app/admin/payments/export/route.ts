import { paymentFilters, reportingPeriod } from "@/schemas/payments";
import { csvRow } from "@/lib/admin";
import { comparePayment } from "@/lib/payments";
import { adminSession } from "@/server/queries/settings";
import { logPayment, paymentRows } from "@/server/queries/payments";
export async function GET(request: Request) {
  const db = await adminSession();
  if (!db) return new Response(null, { status: 403 });
  const f = paymentFilters.parse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  const period = reportingPeriod(f, new Date());
  await logPayment(db, "payments.export");
  const encoder = new TextEncoder();
  let offset = 0;
  const stream = new ReadableStream({
    async pull(controller) {
      if (!offset)
        controller.enqueue(
          encoder.encode(
            "\uFEFF" +
              csvRow([
                "Created UTC",
                "Order",
                "PaymentIntent",
                "Amount minor",
                "Currency",
                "Refunded minor",
                "Fee minor",
                "Fee currency",
                "Method",
                "Status",
                "Dispute",
                "Stripe status",
                "Stripe refunded minor",
                "Check",
                "Checked UTC",
              ]),
          ),
        );
      const { rows, total } = await paymentRows(db, f, offset, 500, period);
      controller.enqueue(
        encoder.encode(
          rows
            .map((p) =>
              csvRow([
                p.created_at,
                p.order_id,
                p.stripe_payment_intent,
                p.amount,
                p.currency,
                p.refunded,
                p.fee,
                p.fee_currency,
                p.method,
                p.status,
                p.dispute,
                p.stripe_status,
                p.stripe_refunded,
                comparePayment(p),
                p.checked_at,
              ]),
            )
            .join(""),
        ),
      );
      offset += rows.length;
      if (!rows.length || offset >= total) controller.close();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fabrique-payments.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}

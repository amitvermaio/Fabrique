import "server-only";
import { reportingPeriod, type PaymentFilters } from "@/schemas/payments";
import { requireOwner } from "./owner";
type Db = Awaited<ReturnType<typeof requireOwner>>;
export const paymentPageSize = 15;
export async function logPayment(
  db: Db,
  activity:
    | "payments.view"
    | "payments.export"
    | "payments.reconcile"
    | "payment.resync"
    | "refund.retry",
  pid?: string,
) {
  const { error } = await db.rpc("payment_audit", { activity, pid });
  if (error) throw Error("Audit unavailable");
}
export async function paymentRows(
  db: Db,
  f: PaymentFilters,
  offset: number,
  size: number,
  period: ReturnType<typeof reportingPeriod>,
) {
  let query = db
    .from("admin_payments")
    .select("*", { count: "exact" })
    .gte("created_at", period.start_at)
    .lt("created_at", period.end_at);
  if (f.status) query = query.eq("status", f.status);
  if (f.method) query = query.eq("method", f.method);
  if (f.view === "issues")
    query = query.or("status.eq.failed,dispute.not.is.null");
  if (f.q)
    query = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(f.q)
      ? query.eq("order_id", f.q)
      : query.ilike(
          "stripe_payment_intent",
          "%" + f.q.replaceAll("_", "\\_") + "%",
        );
  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + size - 1);
  if (error) throw Error("Unable to fetch payments");
  return { rows: data, total: count ?? 0 };
}
export async function paymentPage(f: PaymentFilters) {
  const db = await requireOwner();
  await logPayment(
    db,
    f.view === "reconcile" ? "payments.reconcile" : "payments.view",
  );
  const period = reportingPeriod(f, new Date());
  const [list, summary] = await Promise.all([
    paymentRows(db, f, (f.page - 1) * paymentPageSize, paymentPageSize, period),
    db.rpc("payment_summary", period).single(),
  ]);
  if (summary.error) throw Error("Unable to calculate revenue");
  return { ...list, summary: summary.data };
}

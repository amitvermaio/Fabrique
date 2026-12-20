import "server-only";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { metrics, periods, sqlFilters, type Filters } from "@/schemas/admin";
import { sorting } from "@/lib/admin";
import { adminSession } from "./settings";
type Staff = NonNullable<Awaited<ReturnType<typeof adminSession>>>;
type View =
  | "dashboard.view"
  | "orders.view"
  | "order.view"
  | "orders.export"
  | "invoice.print"
  | "packing.print"
  | "audit.view";
export async function audited(db: Staff, action: View, subject?: string) {
  const result = await db.rpc("admin_read", { action_name: action, subject });
  if (result.error) throw Error("Audit unavailable");
}
export async function requireOwner() {
  const db = await adminSession();
  if (!db) redirect("/account");
  return db;
}
export async function dashboard(raw: unknown) {
  const db = await requireOwner();
  const days = Number(periods.parse(raw));
  await audited(db, "dashboard.view");
  const { data, error } = await db.rpc("admin_metrics", { days });
  if (error) throw Error("Analytics unavailable");
  return { days, stats: metrics.parse(data) };
}
export const pageSize = 20;
export async function orderRows(
  db: Staff,
  f: Filters,
  start: number,
  size: number,
) {
  const { column, ascending } = sorting(f.sort);
  const result = await db
    .rpc("admin_order_rows", { filters: sqlFilters(f) }, { count: "exact" })
    .order(column, { ascending })
    .order("id")
    .range(start, start + size - 1);
  if (result.error) throw Error("Order search unavailable");
  return { rows: result.data, total: result.count ?? 0 };
}
export type Row = Awaited<ReturnType<typeof orderRows>>["rows"][number];
export async function orderPage(f: Filters) {
  const db = await requireOwner();
  await audited(db, "orders.view");
  return orderRows(db, f, (f.page - 1) * pageSize, pageSize);
}
export async function detail(db: Staff, id: string) {
  const { data, error } = await db
    .from("orders")
    .select(
      "id,user_id,email,created_at,shipping_address,tracking_number,tracking_url,status,currency,subtotal,discount,tax,included_tax,shipping,total,stock_state,profiles(full_name),shipping_methods(name),coupons(code),order_items(id,product_name,sku,size,color,price,quantity),order_status_history(id,status,created_at),order_notes(id,author_id,body,created_at),payments(id,status,amount,stripe_payment_intent,created_at,refunds(amount,status))",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw Error("Unable to load order");
  return data;
}
export async function ownerOrder(raw: unknown) {
  const db = await requireOwner();
  const parsed = z.uuid().safeParse(raw);
  if (!parsed.success) notFound();
  const order = await detail(db, parsed.data);
  if (!order || order.total === null) notFound();
  await audited(db, "order.view", order.id);
  const payments = await db
    .from("admin_payments")
    .select("*")
    .eq("order_id", order.id);
  if (payments.error) throw payments.error;
  return { ...order, transactions: payments.data };
}
export async function auditPage(page: number) {
  const db = await requireOwner();
  const start = (page - 1) * 30;
  const result = await db
    .from("audit_logs")
    .select(
      "id,actor_id,profiles(full_name),action,entity,entity_id,created_at,details",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .order("id")
    .range(start, start + 29);
  if (result.error) throw Error("Audit unavailable");
  await audited(db, "audit.view");
  return { rows: result.data, total: result.count ?? 0 };
}

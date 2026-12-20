import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireOwner } from "./owner";
import { search } from "@/schemas/management";
type Section =
  | "products"
  | "customers"
  | "inventory"
  | "reviews"
  | "returns"
  | "settings"
  | "coupons"
  | "shipping";
export async function staff(section: Section, op = "view", id?: string) {
  const db = await requireOwner();
  await record(db, section, op, id);
  return db;
}
export async function record(
  db: Awaited<ReturnType<typeof requireOwner>>,
  section: Section,
  op: string,
  id?: string,
) {
  const audit = await db.rpc("manage_store", { op, fields: { section, id } });
  if (audit.error) throw Error("Unable to audit access");
}
export function identifier(raw: string) {
  const v = z.uuid().safeParse(raw);
  if (!v.success) notFound();
  return v.data;
}
function matches(value: unknown, q: string): boolean {
  if (typeof value === "string") return value.toLowerCase().includes(q);
  if (value && typeof value === "object")
    return Object.values(value).some((item) => matches(item, q));
  return false;
}
export function pageOf<T>(
  rows: T[],
  raw: unknown,
  match: (row: T, filter: string) => boolean = () => true,
) {
  const f = search.parse(raw);
  const items = rows.filter(
    (row) => match(row, f.filter) && (!f.q || matches(row, f.q.toLowerCase())),
  );
  const start = (f.page - 1) * 20;
  return {
    ...f,
    rows: items.slice(start, start + 20),
    total: items.length,
    pages: Math.ceil(items.length / 20),
  };
}
export async function collect<T>(
  query: (
    start: number,
    end: number,
  ) => PromiseLike<{ data: T[] | null; error: unknown }>,
) {
  const rows: T[] = [];
  for (;;) {
    const { data, error } = await query(rows.length, rows.length + 199);
    if (error || !data) throw Error("Unable to load records");
    rows.push(...data);
    if (data.length < 200) return rows;
  }
}
export async function customers(raw: unknown) {
  const db = await staff("customers");
  const rows = await collect((a, b) =>
    db
      .rpc("staff_customers")
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  return pageOf(rows, raw, (r, f) => f !== "blocked" || r.blocked);
}
export async function customerDetails(raw: string, params: unknown) {
  const id = identifier(raw);
  const db = await staff("customers", "view", id);
  const { data, error } = await db
    .rpc("staff_customers")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  const orders = await collect((a, b) =>
    db
      .from("orders")
      .select("id,status,total,currency,created_at")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  return { customer: data, orders: pageOf(orders, params) };
}
export async function moderation(raw: unknown) {
  const db = await staff("reviews");
  const reviews = await collect((a, b) =>
    db
      .from("reviews")
      .select(
        "id,approved,body,display_name,rating,photo_path,created_at,products(name)",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  const questions = await collect((a, b) =>
    db
      .from("questions")
      .select("id,approved,body,created_at,products(name)")
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  const answers = await collect((a, b) =>
    db
      .from("answers")
      .select("id,approved,body,created_at,questions(body,products(name))")
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  return pageOf(
    [
      ...reviews.map((r) => ({ ...r, table: "reviews" as const })),
      ...questions.map((r) => ({ ...r, table: "questions" as const })),
      ...answers.map((r) => ({ ...r, table: "answers" as const })),
    ].sort(
      (a, b) =>
        Number(a.approved) - Number(b.approved) ||
        b.created_at.localeCompare(a.created_at),
    ),
    raw,
    (r, f) => !f || f === r.table || (f === "pending" && !r.approved),
  );
}
export async function returnQueue(raw: unknown) {
  const db = await staff("returns");
  const rows = await collect((a, b) =>
    db
      .from("returns")
      .select(
        "id,quantity,reason,request_kind,status,photo_paths,created_at,order_items(order_id,product_name,sku,price,currency,orders(email))",
      )
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
  const page = pageOf(rows, raw, (r, f) => !f || f === r.status);
  const ids = page.rows.map((r) => r.order_items.order_id);
  const transactions = ids.length
    ? await db.from("admin_payments").select("*").in("order_id", ids)
    : { data: [], error: null };
  if (transactions.error) throw transactions.error;
  return { ...page, payments: transactions.data ?? [] };
}
export async function preferences() {
  const db = await staff("settings");
  const { data, error } = await db.from("store_settings").select("*").single();
  if (error) throw error;
  return data;
}

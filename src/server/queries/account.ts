import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { z } from "zod";
import { identity } from "./checkout";
export const customer = cache(async () => {
  const { db, user } = await identity();
  if (!user) redirect("/login");
  return { db, user };
});
export async function profile() {
  const { db, user } = await customer();
  const { data, error } = await db
    .from("profiles")
    .select("full_name,delivery_alerts,return_alerts,stock_alerts,cart_alerts")
    .eq("id", user.id)
    .single();
  if (error) throw error;
  return { ...data, email: user.email };
}
export async function addresses() {
  const { db, user } = await customer();
  const { data, error } = await db
    .from("addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at");
  if (error) throw error;
  return data;
}
export async function orders() {
  const { db, user } = await customer();
  const { data, error } = await db
    .from("orders")
    .select(
      "id,status,total,currency,created_at,order_items(variant_id,product_name,quantity)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function customerOrder(raw: unknown) {
  const id = z.uuid().safeParse(raw);
  if (!id.success) return null;
  const { db, user } = await identity();
  if (!user) return null;
  const { data, error } = await db
    .from("orders")
    .select(
      "id,created_at,status,tracking_number,tracking_url,shipping_address,total,subtotal,discount,tax,included_tax,shipping,currency,order_status_history(id,status,created_at),order_items(id,product_name,variant_id,sku,size,color,quantity,price,returns(id,reason,quantity,request_kind,status,photo_paths)),payments(status)",
    )
    .eq("user_id", user.id)
    .eq("id", id.data)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const refunded = await db.rpc("receipt_refunded", { oid: id.data });
  if (refunded.error) throw refunded.error;
  return { ...data, refunded: refunded.data };
}
export type CustomerOrder = NonNullable<
  Awaited<ReturnType<typeof customerOrder>>
>;
export async function reviews() {
  const { db, user } = await customer();
  const { data, error } = await db
    .from("reviews")
    .select(
      "id,rating,body,approved,verified_purchase,created_at,products(name,slug)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}
export async function notifications() {
  const { db, user } = await customer();
  const [alerts, subscriptions] = await Promise.all([
    db
      .from("account_notifications")
      .select("id,message,order_id,created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30),
    db
      .from("stock_subscriptions")
      .select(
        "id,available_at,product_variants(color,size,stock,products(name,slug))",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ]);
  if (alerts.error || subscriptions.error)
    throw Error("Could not load notifications");
  return { alerts: alerts.data, subscriptions: subscriptions.data };
}

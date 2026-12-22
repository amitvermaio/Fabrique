import "server-only";
import { cookies } from "next/headers";
import { z } from "zod";
import { serviceClient } from "@/lib/supabase/admin";
import { identity } from "./checkout";

async function guestAccess(id: string) {
  const token = z
    .uuid()
    .safeParse((await cookies()).get("fabrique-order-" + id)?.value);
  return token.success ? token.data : null;
}
async function lookup(id: string) {
  const { data, error } = await serviceClient()
    .from("orders")
    .select(
      "id,user_id,status,created_at,subtotal,discount,tax,included_tax,shipping,total,currency,order_items(variant_id,product_name,color,size,quantity,price),payments(status),checkout_attempts!inner(access_token,guest_cart,session_id,expires_at,mail_sent_at)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
}
export async function ownedOrder(raw: unknown) {
  const id = z.uuid().safeParse(raw);
  if (!id.success) return null;
  const [order, { user }, token] = await Promise.all([
    lookup(id.data),
    identity(),
    guestAccess(id.data),
  ]);
  if (!order?.checkout_attempts) return null;
  if (
    order.user_id
      ? user?.id !== order.user_id
      : token !== order.checkout_attempts.access_token
  )
    return null;
  return order;
}
// A guest bag only clears after the server has processed a paid webhook.
export async function purchasedGuestBag(token: string) {
  const jar = await cookies();
  const id = z.uuid().safeParse(jar.get("fabrique-bag-order")?.value);
  if (!id.success) return false;
  const secret = await guestAccess(id.data);
  if (!secret) return false;
  const { data, error } = await serviceClient()
    .from("checkout_attempts")
    .select("guest_cart,mail_queued_at")
    .eq("order_id", id.data)
    .eq("access_token", secret)
    .eq("guest_cart", token)
    .maybeSingle();
  if (error) throw error;
  return !!data?.mail_queued_at;
}

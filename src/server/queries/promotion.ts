import "server-only";
import { serviceClient } from "@/lib/supabase/admin";
export async function promotion(code: string, buyer?: string, email?: string) {
  const db = serviceClient();
  const promo = await db
    .from("coupons")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (promo.error) throw promo.error;
  if (!promo.data) return null;
  const counts = await db
    .rpc("coupon_usage", {
      buyer: buyer ?? crypto.randomUUID(),
      contact: email ?? "",
      promo_id: promo.data.id,
    })
    .single();
  if (counts.error) throw counts.error;
  return { ...promo.data, ...counts.data };
}

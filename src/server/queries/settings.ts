import "server-only";
import { serverClient } from "@/lib/supabase/server";
import { isAdmin } from "./admin";
export async function adminSession() {
  const db = await serverClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  return user && (await isAdmin(db, user.id)) ? db : null;
}
export async function pricingSettings(section: "coupons" | "shipping") {
  const db = await adminSession();
  if (!db) return null;
  const audit = await db.rpc("manage_store", {
    op: "view",
    fields: { section },
  });
  if (audit.error) throw Error("Audit unavailable");
  const [rates, coupons] = await Promise.all([
    db
      .from("shipping_methods")
      .select("*")
      .eq("currency", "INR")
      .in("code", ["standard", "express"])
      .order("price"),
    db.from("coupons").select("*").eq("currency", "INR").order("code"),
  ]);
  if (rates.error || coupons.error) throw Error("Unable to load settings");
  return { rates: rates.data, coupons: coupons.data };
}

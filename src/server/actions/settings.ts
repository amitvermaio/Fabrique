"use server";
import { revalidatePath, updateTag } from "next/cache";
import { adminSession } from "@/server/queries/settings";
import { settings } from "@/schemas/pricing";
type Result = { ok: true; data: string } | { ok: false; error: string };
export async function saveSettings(form: FormData): Promise<Result> {
  const db = await adminSession();
  if (!db) return { ok: false, error: "An admin account is required." };
  const parsed = settings.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const v = parsed.data;
  if (v.kind === "rate") {
    const { error } = await db
      .from("shipping_methods")
      .update({
        price: v.price,
        free_from: v.code === "standard" ? v.free_from : null,
      })
      .eq("code", v.code)
      .eq("currency", "INR")
      .select("id")
      .single();
    if (error) return { ok: false, error: "Could not save delivery settings." };
  } else {
    const row = {
      code: v.code,
      currency: "INR",
      minimum: v.minimum,
      percent_off: v.percent_off,
      amount_off: v.amount_off,
      max_discount: v.max_discount,
      active: !!v.active,
      ends_at: v.ends_at,
      usage_limit: v.usage_limit,
      per_customer_limit: v.per_customer_limit,
    };
    const result = v.id
      ? await db
          .from("coupons")
          .update(row)
          .eq("id", v.id)
          .eq("currency", "INR")
          .select("id")
          .single()
      : await db.from("coupons").insert(row).select("id").single();
    if (result.error)
      return {
        ok: false,
        error:
          result.error.code === "23505"
            ? "This code already exists."
            : "Check the expiry is after the start date and retry.",
      };
  }
  updateTag("catalog");
  revalidatePath(v.kind === "rate" ? "/admin/shipping" : "/admin/coupons");
  return { ok: true, data: "Settings saved" };
}

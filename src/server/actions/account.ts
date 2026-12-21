"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { revalidatePath } from "next/cache";
import { identity } from "@/server/queries/checkout";
import { publicClient } from "@/server/queries/publicClient";
import { accountEdit, type AccountResult } from "@/schemas/account";
const fail = (error: string) => ({ ok: false as const, error });
export async function editAccount(form: FormData): Promise<AccountResult> {
  const parsed = accountEdit.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data;
  const { user, db } = await identity();
  if (!user) return fail("Please sign in to continue.");
  const owner = user.id;
  let message = "Changes saved";
  switch (v.action) {
    case "profile": {
      const result = await db
        .from("profiles")
        .update({ full_name: v.full_name })
        .eq("id", owner)
        .select("id")
        .single();
      if (result.error) return fail("Could not update your profile.");
      break;
    }
    case "password": {
      if (!(await permit("auth"))) return fail(slowDown);
      if (!user.email) return fail("Use password recovery to continue.");
      const verify = publicClient().auth;
      const credentials = await verify.signInWithPassword({
        email: user.email,
        password: v.current,
      });
      if (credentials.error || credentials.data.user?.id !== owner)
        return fail("Check your current password and try again.");
      await verify.signOut({ scope: "local" });
      const { error } = await db.auth.updateUser({
        password: v.password,
        current_password: v.current,
      });
      if (error)
        return fail(
          "Could not update your password. Sign in again or use password recovery.",
        );
      message = "Password updated";
      break;
    }
    case "address": {
      const row = {
        user_id: owner,
        recipient: v.recipient,
        phone: v.phone,
        line1: v.line1,
        line2: v.line2,
        city: v.city,
        region: v.region,
        postal_code: v.postal_code,
        country: v.country,
      };
      const result = v.id
        ? await db
            .from("addresses")
            .update(row)
            .eq("id", v.id)
            .eq("user_id", owner)
            .select("id")
            .single()
        : await db.from("addresses").insert(row);
      if (result.error) return fail("Could not save this address.");
      message = "Address saved";
      break;
    }
    case "default": {
      const { error } = await db.rpc("default_address", { aid: v.id });
      if (error) return fail("Could not change the default address.");
      break;
    }
    case "delete": {
      const { error } = await db
        .from("addresses")
        .delete()
        .eq("user_id", owner)
        .eq("id", v.id)
        .select("id")
        .single();
      if (error) return fail("Could not delete this address.");
      message = "Address removed";
      break;
    }
    case "preferences": {
      const { error } = await db
        .from("profiles")
        .update({
          delivery_alerts: v.delivery_alerts,
          return_alerts: v.return_alerts,
          stock_alerts: v.stock_alerts,
          cart_alerts: v.cart_alerts,
        })
        .eq("id", owner)
        .select("id")
        .single();
      if (error) return fail("Could not save preferences.");
      break;
    }
    case "subscribe": {
      const { error } = await db.rpc("subscribe_stock", { variant: v.id });
      if (error)
        return fail(
          "This size may be available again. Refresh the product page.",
        );
      message = "Stock alert saved. Manage email delivery in your account.";
      break;
    }
    case "unsubscribe": {
      const { error } = await db
        .from("stock_subscriptions")
        .delete()
        .eq("user_id", owner)
        .eq("id", v.id)
        .select("id")
        .single();
      if (error) return fail("Could not remove alert.");
      message = "Stock alert removed";
    }
  }
  revalidatePath("/account", "layout");
  if (["address", "default", "delete"].includes(v.action))
    revalidatePath("/checkout");
  return { ok: true, data: message };
}

"use server";
import { z } from "zod";
import { ownedOrder } from "@/server/queries/orders";
import { testStripe } from "@/server/stripe";
export async function manageSession(
  raw: unknown,
): Promise<{ ok: true; data: string | null } | { ok: false; error: string }> {
  const req = z
    .object({ id: z.uuid(), action: z.enum(["resume", "expire"]) })
    .safeParse(raw);
  if (!req.success) return { ok: false, error: "Invalid request." };
  try {
    const o = await ownedOrder(req.data.id);
    const session = o?.checkout_attempts?.session_id;
    if (!session || o?.status !== "pending")
      return { ok: false, error: "This payment is no longer available." };
    const client = testStripe().checkout.sessions;
    if (req.data.action === "expire") {
      await client.expire(session);
      return { ok: true, data: null };
    }
    const current = await client.retrieve(session);
    if (current.status !== "open" || !current.url || current.livemode)
      throw Error();
    return { ok: true, data: current.url };
  } catch {
    return {
      ok: false,
      error: "Could not update this payment. Refresh the order and try again.",
    };
  }
}

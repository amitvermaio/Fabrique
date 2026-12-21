import "server-only";
import { headers } from "next/headers";
import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { serviceClient } from "@/lib/supabase/admin";

const quotas = {
  auth: 12,
  coupon: 30,
  search: 90,
  newsletter: 10,
  contact: 10,
} as const;
export const slowDown =
  "Too many requests. Please wait a minute and try again.";
export async function permit(scope: keyof typeof quotas) {
  const h = await headers();
  // Only trust a header that the deployment's ingress overwrites.
  const name = process.env.TRUSTED_IP_HEADER;
  const candidate = name ? h.get(name)?.trim() : "";
  const source = candidate && isIP(candidate) ? candidate : "shared";
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return false;
  const bucket_key = createHmac("sha256", secret)
    .update("quota:" + scope + ":" + source)
    .digest("hex");
  try {
    const { data, error } = await serviceClient()
      .rpc("take_request", {
        bucket_key,
        ceiling_count: quotas[scope],
        window_seconds: 60,
      })
      .abortSignal(AbortSignal.timeout(3500));
    return !error && data === true;
  } catch {
    return false;
  }
}

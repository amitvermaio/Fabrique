import { deliverMarket } from "@/server/marketMail";
import { deliverRefunds } from "@/server/refundMail";
import { deliverUpdates } from "@/server/accountMail";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
export async function POST(request: Request) {
  const key = process.env.CRON_SECRET;
  const auth = z
    .string()
    .max(1024)
    .safeParse(request.headers.get("authorization"));
  if (!key || !auth.success) return new Response(null, { status: 401 });
  const expected = Buffer.from("Bearer " + key),
    actual = Buffer.from(auth.data);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
    return new Response(null, { status: 401 });
  try {
    const data = {
      ...(await deliverUpdates()),
      refunds: await deliverRefunds(),
      market: await deliverMarket(),
    };
    return Response.json({ ok: true, data });
  } catch {
    return Response.json(
      { ok: false, error: "Delivery unavailable" },
      { status: 503 },
    );
  }
}

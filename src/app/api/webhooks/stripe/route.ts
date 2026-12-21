import { stripeBody } from "@/server/stripeBody";
import { processWebhook } from "@/server/stripeEvents";
export async function POST(request: Request) {
  const body = await stripeBody(request);
  const status =
    typeof body === "number"
      ? body
      : await processWebhook(body.raw, body.signature);
  return Response.json(
    { received: status === 200 },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

import { processWebhook } from "@/server/stripeEvents";
export async function POST(request: Request) {
  const status = await processWebhook(
    await request.text(),
    request.headers.get("stripe-signature"),
  );
  return Response.json({ received: status === 200 }, { status });
}

import type Stripe from "stripe";
export function sessionParams(input: {
  id: string;
  key: string;
  email: string;
  total: number;
  expires: string;
  site: string;
}): Stripe.Checkout.SessionCreateParams {
  const metadata = { order_id: input.id, attempt_key: input.key };
  return {
    mode: "payment",
    allowed_payment_method_types: ["card"],
    customer_email: input.email,
    client_reference_id: input.id,
    metadata,
    payment_intent_data: { metadata },
    expires_at: Math.floor(Date.parse(input.expires) / 1000),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "inr",
          unit_amount: input.total,
          product_data: {
            name: "Fabrique · Order " + input.id.slice(0, 8).toUpperCase(),
            description: "Includes delivery and any applied discount",
          },
        },
      },
    ],
    success_url: new URL("/order/success?order=" + input.id, input.site).href,
    cancel_url: new URL("/order/" + input.id + "?back=1", input.site).href,
  };
}

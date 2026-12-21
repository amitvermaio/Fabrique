import { createServer } from "node:http";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { expect } from "@playwright/test";

const host = "http://127.0.0.1:3199";
export async function providers(origin: string, fixture: boolean) {
  const ref = randomUUID().replaceAll("-", "");
  const pi = "pi_" + ref,
    charge = "ch_" + ref,
    session = "cs_test_" + ref;
  const mail: string[] = [];
  let amount = 0,
    success = "",
    order = "",
    attempt = "",
    refund = "",
    requestId = "";
  const metadata = () => ({ order_id: order, attempt_key: attempt });
  const server = createServer(async (req, res) => {
    const url = new URL(req.url!, host);
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk);
    const body = Buffer.concat(chunks).toString();
    const fields = new URLSearchParams(body);
    const json = (data: unknown) => {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(data));
    };
    if (url.pathname === "/emails" && req.method === "POST") {
      mail.push(JSON.parse(body).subject);
      return json({ id: randomUUID() });
    }
    if (fixture) {
      if (url.pathname === "/pay/" + session) {
        res.setHeader("content-type", "text/html");
        res.end("<h1>Local checkout fixture</h1>");
        return;
      }
      if (url.pathname === "/v1/checkout/sessions" && req.method === "POST") {
        amount = Number(fields.get("line_items[0][price_data][unit_amount]"));
        order = fields.get("metadata[order_id]") ?? "";
        attempt = fields.get("metadata[attempt_key]") ?? "";
        success = fields.get("success_url") ?? "";
        return json({
          id: session,
          object: "checkout.session",
          livemode: false,
          amount_total: amount,
          currency: "inr",
          url: host + "/pay/" + session,
        });
      }
      if (url.pathname === "/v1/payment_intents/" + pi)
        return json({
          id: pi,
          object: "payment_intent",
          livemode: false,
          amount,
          amount_received: amount,
          status: "succeeded",
          currency: "inr",
          metadata: metadata(),
          latest_charge: {
            id: charge,
            amount_refunded: refund ? amount : 0,
            payment_method_details: { type: "card" },
          },
        });
      if (
        url.pathname === "/v1/refunds" &&
        req.method === "POST" &&
        fields.get("payment_intent") === pi &&
        Number(fields.get("amount")) === amount
      ) {
        requestId = fields.get("metadata[refund_request]") ?? "";
        refund = "re_" + ref;
        return json({
          id: refund,
          object: "refund",
          amount,
          status: "succeeded",
        });
      }
      if (
        url.pathname === "/v1/refunds" &&
        req.method === "GET" &&
        url.searchParams.get("charge") === charge &&
        refund
      )
        return json({
          object: "list",
          has_more: false,
          url: "/v1/refunds",
          data: [
            {
              id: refund,
              amount,
              status: "succeeded",
              metadata: { refund_request: requestId },
            },
          ],
        });
    }
    res.writeHead(404);
    res.end();
  });
  server.listen(3199, "127.0.0.1");
  await once(server, "listening");
  async function send(type: string, object: object) {
    const payload = JSON.stringify({
      type,
      id: "evt_" + ref + (type === "charge.refunded" ? "refund" : "paid"),
      livemode: false,
      data: { object },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: process.env.STRIPE_WEBHOOK_SECRET!,
    });
    for (let delivery = 0; delivery < 2; delivery++) {
      const response = await fetch(origin + "/api/webhooks/stripe", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "stripe-signature": signature,
        },
        body: payload,
      });
      expect(response.status, type + " delivery " + delivery).toBe(200);
    }
  }
  return {
    mail,
    checkout: host + "/pay/" + session,
    close: () => server.close(),
    async paid() {
      expect(amount).toBe(249900);
      expect(success).toBe(origin + "/order/success?order=" + order);
      await send("checkout.session.completed", {
        id: session,
        mode: "payment",
        payment_status: "paid",
        currency: "inr",
        amount_total: amount,
        payment_intent: pi,
        metadata: metadata(),
      });
      return success;
    },
    async refunded() {
      await expect.poll(() => requestId).toBeTruthy();
      await send("charge.refunded", {
        id: charge,
        payment_intent: pi,
        currency: "inr",
        amount,
        amount_refunded: amount,
        metadata: metadata(),
      });
    },
  };
}

import type { CustomerOrder } from "@/server/queries/account";
export function canInvoice(order: {
  payments: { status: string; refunds?: unknown[] }[];
}) {
  return order.payments.some((p) =>
    ["succeeded", "partially_refunded", "refunded"].includes(p.status),
  );
}
export function dateText(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}
export function destination(address: CustomerOrder["shipping_address"]) {
  if (!address || typeof address !== "object" || Array.isArray(address))
    return "";
  return [
    "recipient",
    "line1",
    "line2",
    "city",
    "region",
    "postal_code",
    "country",
  ]
    .map((k) => address[k])
    .filter((v) => typeof v === "string" && v)
    .join(", ");
}

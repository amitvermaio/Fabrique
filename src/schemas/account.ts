import { z } from "zod";
import { addressSchema } from "./checkout";
const checkbox = z
  .literal("on")
  .optional()
  .transform((v) => v === "on");
const id = z.uuid();
export const accountEdit = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("profile"),
    full_name: z.string().trim().min(2, "Enter your full name.").max(120),
  }),
  z
    .object({
      action: z.literal("password"),
      current: z.string().min(1).max(128),
      password: z.string().min(8, "Use at least 8 characters.").max(128),
      confirm: z.string().max(128),
    })
    .refine((v) => v.password === v.confirm, "The passwords do not match.")
    .refine((v) => v.password !== v.current, "Choose a different password."),
  addressSchema.extend({ action: z.literal("address"), id: id.optional() }),
  z.object({ action: z.literal("default"), id }),
  z.object({ action: z.literal("delete"), id }),
  z.object({
    action: z.literal("preferences"),
    stock_alerts: checkbox,
    cart_alerts: checkbox,
    return_alerts: checkbox,
    delivery_alerts: checkbox,
  }),
  z.object({ action: z.literal("subscribe"), id }),
  z.object({ action: z.literal("unsubscribe"), id }),
]);
export const requestSchema = z.object({
  order: id,
  kind: z.enum(["return", "refund"]),
  reason: z.string().trim().min(3, "Please describe the problem.").max(1000),
  items: z
    .array(z.object({ id, quantity: z.coerce.number().int().min(1).max(99) }))
    .min(1, "Select at least one item.")
    .max(100)
    .refine(
      (items) => new Set(items.map((i) => i.id)).size === items.length,
      "Select each item only once.",
    ),
  photos: z
    .array(z.file().max(250000).mime(["image/jpeg", "image/png", "image/webp"]))
    .max(3, "Choose up to three photos."),
});
export const trackingLink = z.url({ protocol: /^https$/ }).max(2048);
export type AccountResult =
  { ok: true; data: string } | { ok: false; error: string };

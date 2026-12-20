import { z } from "zod";
import { basket } from "./cart";
import { pinSchema } from "./catalog";
const field = z
  .string()
  .trim()
  .min(2, "Enter at least two characters.")
  .max(120);
export const addressSchema = z.object({
  recipient: field,
  line1: field,
  line2: z.string().trim().max(120),
  city: field,
  region: field,
  postal_code: pinSchema,
  country: z.literal("IN"),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+91[ -]?)?[6-9]\d{9}$/, "Enter an Indian mobile number."),
});
export const formSchema = addressSchema.extend({
  email: z.email().max(254),
  save: z.boolean(),
});
export const selectionSchema = basket
  .pick({ quantities: true, method: true, code: true })
  .extend({ direct: z.boolean() })
  .refine((s) => {
    const lines = Object.values(s.quantities);
    return s.direct ? lines.length === 1 && lines[0] === 1 : lines.length > 0;
  }, "Choose items before checkout.");
export const checkoutSchema = z.object({
  form: formSchema,
  selection: selectionSchema,
  token: z.uuid().nullable(),
  viewer: z.uuid().nullable(),
});
export type ShippingForm = z.infer<typeof formSchema>;
export type Selection = z.infer<typeof selectionSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;

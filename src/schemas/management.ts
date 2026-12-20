import { z } from "zod";
import { slugSchema } from "./catalog";
import { priceMinor } from "@/lib/listing";
const text = (max: number) => z.string().trim().min(1).max(max);
const count = z
  .string()
  .regex(/^\d{1,7}$/, "Enter a non-negative integer.")
  .transform(Number);
const amount = z
  .string()
  .regex(/^\d{1,6}(\.\d{1,2})?$/, "Enter rupees with up to two decimal places.")
  .transform(priceMinor);
const version = z.iso.datetime({ offset: true });
const id = z.uuid();
const detail = { id: id.optional(), version: version.optional() };
const variant = z
  .object({
    ...detail,
    sku: text(100),
    size: text(60),
    color: text(80),
    price: amount.pipe(z.int().positive()),
    compare: z.union([z.literal("").transform(() => null), amount]),
    stock: count,
    threshold: count,
  })
  .refine(
    (v) => v.compare === null || v.compare > v.price,
    "Compare price must exceed the selling price.",
  );
export const productSchema = z
  .object({
    ...detail,
    name: text(180),
    slug: slugSchema,
    description: text(8000),
    brand: text(120),
    category: id,
    state: z.enum(["draft", "published", "archived"]),
    seo_title: z.string().trim().max(100),
    seo_description: z.string().trim().max(320),
    images: z.array(z.url().max(2048)).max(12),
    model: z.union([z.literal("").transform(() => null), z.url().max(2048)]),
    variants: z.array(variant).min(1).max(100),
    reason: z.string().trim().max(240),
  })
  .refine(
    (p) => p.state !== "published" || p.images.length > 0,
    "Add at least one image before publishing.",
  )
  .refine(
    (p) => new Set(p.variants.map((v) => v.sku)).size === p.variants.length,
    "SKUs must be unique.",
  )
  .refine(
    (p) =>
      new Set(p.variants.map((v) => JSON.stringify([v.size, v.color]))).size ===
      p.variants.length,
    "Each size and color pair must be unique.",
  );
export type Draft = z.input<typeof productSchema>;
export const batchSchema = z.array(productSchema).min(1).max(100);
const email = z.union([
  z.literal("").transform(() => null),
  z.email().max(254),
]);
export const management = z.discriminatedUnion("op", [
  z.object({
    op: z.literal("inventory"),
    id,
    version,
    stock: count,
    threshold: count,
    reason: text(240),
  }),
  z.object({ op: z.literal("archive"), id, version }),
  z.object({ op: z.literal("block"), id, blocked: z.stringbool() }),
  z.object({
    op: z.literal("moderate"),
    id,
    table: z.enum(["questions", "answers", "reviews"]),
    approved: z.stringbool(),
  }),
  z.object({
    op: z.literal("return"),
    id,
    status: z.enum(["approved", "rejected", "received"]),
  }),
  z.object({
    op: z.literal("settings"),
    name: text(100),
    contact: z.string().trim().max(240),
    support_email: email,
    reply_email: email,
    currency: z.literal("INR"),
    tax_bps: amount.pipe(z.int().max(10000)),
  }),
]);
export const search = z.object({
  page: z.coerce.number().int().min(1).max(100000).catch(1),
  q: z.string().trim().max(100).catch(""),
  filter: z.string().max(40).catch(""),
});
export const blankVariant = {
  size: "",
  color: "",
  sku: "",
  stock: "0",
  threshold: "5",
  price: "",
  compare: "",
};

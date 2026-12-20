import { it, expect, vi, afterEach } from "vitest";
import sharp from "sharp";
import { catalogCsv, parseCatalog } from "@/server/catalogCsv";
import {
  batchSchema,
  management,
  productSchema,
  type Draft,
} from "@/schemas/management";
import { prepareMedia, validGlb } from "@/server/catalogMedia";
import { catalogAsset } from "@/lib/catalogMedia";
const id = "ad112233-2222-4333-8444-555555555555";
const version = "2026-12-20T10:00:00.000Z";
const row: Draft = {
  id,
  version,
  category: id,
  name: 'Jacket, "silk"',
  slug: "jacket",
  brand: "Fabrique",
  description: "=Test\nTwo lines",
  state: "published",
  images: ["https://images.unsplash.com/photo-123"],
  model: "",
  seo_title: "Jacket",
  seo_description: "",
  reason: "Count",
  variants: [
    {
      id,
      version,
      sku: "FAB1",
      size: "M",
      color: "Blue",
      price: "199.09",
      compare: "200",
      stock: "0",
      threshold: "2",
    },
    {
      size: "L",
      color: "Blue",
      sku: "FAB2",
      price: "220",
      compare: "",
      stock: "3",
      threshold: "5",
    },
  ],
};
afterEach(() => vi.unstubAllEnvs());
it("round trips quoted products, repeated variants and spreadsheet escapes", () => {
  const csv = catalogCsv([row]);
  expect(csv).toContain("'=Test");
  const items = parseCatalog(csv);
  expect(items).toEqual([row]);
  expect(batchSchema.parse(items)[0].variants[0].price).toBe(19909);
  expect(() => parseCatalog(csv.replace('"id"', '"invalid"'))).toThrow();
  expect(() => parseCatalog(csv.replace("Fabrique", "Other"))).toThrow();
});
it("rejects incomplete listings and duplicate options", () => {
  expect(productSchema.safeParse({ ...row, images: [] }).success).toBe(false);
  expect(
    productSchema.safeParse({ ...row, state: "draft", images: [] }).success,
  ).toBe(true);
  expect(
    productSchema.safeParse({
      ...row,
      variants: [...row.variants, row.variants[0]],
    }).success,
  ).toBe(false);
  expect(
    productSchema.safeParse({
      ...row,
      variants: [{ ...row.variants[0], compare: "10" }],
    }).success,
  ).toBe(false);
});
it("restricts commands to validated targets and prevents manual refund settlement", () => {
  const change = {
    op: "inventory",
    id,
    version,
    stock: "0",
    threshold: "2",
    reason: "Inventory count",
  };
  expect(management.parse(change)).toMatchObject({ stock: 0, threshold: 2 });
  for (const input of [
    { ...change, stock: "-1" },
    { ...change, reason: " " },
    { op: "moderate", id, table: "profiles", approved: "true" },
    { op: "return", id, status: "refunded" },
  ])
    expect(management.safeParse(input).success).toBe(false);
  const settings = {
    op: "settings",
    contact: "",
    name: "Store",
    currency: "INR",
    support_email: "",
    reply_email: "",
    tax_bps: "12.25",
  };
  expect(management.parse(settings)).toMatchObject({ tax_bps: 1225 });
  expect(management.safeParse({ ...settings, currency: "EUR" }).success).toBe(
    false,
  );
});
it("limits storage media to the configured bucket and extension", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.invalid");
  const url =
    "https://example.invalid/storage/v1/object/public/fabrique-catalog/" + id;
  expect(catalogAsset(url + ".glb", true)).toBe(true);
  expect(catalogAsset(url + ".webp")).toBe(true);
  expect(catalogAsset(url + ".glb")).toBe(false);
  expect(
    catalogAsset(url.replace("example.invalid", "elsewhere.invalid") + ".webp"),
  ).toBe(false);
});
it("converts catalog photos to WebP and rejects invalid model uploads", async () => {
  const bytes = await sharp({
    create: { width: 8, height: 10, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  const result = await prepareMedia(
    new File([new Uint8Array(bytes)], "one.png"),
  );
  expect((await sharp(result.data).metadata()).format).toBe("webp");
  expect(validGlb(bytes)).toBe(false);
  const model = (external: boolean) => {
    const json = JSON.stringify({
      asset: { version: "2.0" },
      buffers: [external ? { uri: "https://example.invalid" } : {}],
      meshes: [{}],
    });
    const text = json.padEnd(Math.ceil(json.length / 4) * 4);
    const b = Buffer.alloc(32 + text.length);
    b.write("glTF");
    b.writeUInt32LE(2, 4);
    b.writeUInt32LE(b.length, 8);
    b.writeUInt32LE(text.length, 12);
    b.write("JSON" + text, 16);
    b.writeUInt32LE(4, 20 + text.length);
    b.write("BIN", 24 + text.length);
    return b;
  };
  expect(validGlb(model(false))).toBe(true);
  expect(validGlb(model(true))).toBe(false);
});

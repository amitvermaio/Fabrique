import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { dateText, destination } from "@/lib/order";
import type { CustomerOrder } from "./queries/account";
type Invoice = Pick<
  CustomerOrder,
  | "id"
  | "created_at"
  | "currency"
  | "shipping_address"
  | "subtotal"
  | "total"
  | "discount"
  | "shipping"
  | "tax"
> & {
  included_tax?: number | null;
  order_items: Pick<
    CustomerOrder["order_items"][number],
    "product_name" | "price" | "size" | "color" | "quantity"
  >[];
};
export async function invoice(order: Invoice, packing = false) {
  if (order.total === null) throw Error("Missing order total");
  const pdf = await PDFDocument.create();
  pdf.setTitle(
    "Fabrique · " + (packing ? "Packing slip " : "Invoice ") + order.id,
  );
  pdf.registerFontkit(fontkit);
  const bytes = await readFile(
    join(
      process.cwd(),
      "node_modules/@fontsource/noto-sans/files/noto-sans-latin-400-normal.woff",
    ),
  );
  const font = await pdf.embedFont(bytes, { subset: true });
  const display = await pdf.embedFont(StandardFonts.TimesRoman);
  const characters = new Set(font.getCharacterSet());
  function clean(value: string) {
    return Array.from(value.normalize().replace(/\s+/g, " "))
      .map((c) => (characters.has(c.codePointAt(0)!) ? c : "?"))
      .join("");
  }
  const amount = (n: number) => order.currency + " " + (n / 100).toFixed(2);
  const ink = rgb(0.09, 0.12, 0.16);
  let page = pdf.addPage([595, 842]),
    y = 0;
  function write(value: string, x: number, size = 10, right = false) {
    const text = clean(value);
    page.drawText(text, {
      x: right ? x - font.widthOfTextAtSize(text, size) : x,
      y,
      font,
      size,
      color: ink,
    });
  }
  function rule() {
    page.drawLine({
      start: { x: 44, y },
      end: { x: 551, y },
      thickness: 0.6,
      color: rgb(0.75, 0.75, 0.75),
    });
  }
  function start() {
    page.drawText("Fabrique", {
      x: 44,
      y: 774,
      font: display,
      size: 34,
      color: ink,
    });
    y = 779;
    write(packing ? "PACKING SLIP" : "INVOICE   /   TEST MODE", 551, 11, true);
    y = 748;
    rule();
    y -= 24;
    write("Order " + order.id, 44, 9);
    write(dateText(order.created_at), 551, 10, true);
    y = 34;
    write("Fabrique     /     Test order · No real charge", 44, 9);
    write("Page " + pdf.getPageCount(), 551, 9, true);
    y = 692;
  }
  function space(height: number) {
    if (y - height < 60) {
      page = pdf.addPage([595, 842]);
      start();
    }
  }
  function wrap(value: string, width: number) {
    const rows: string[] = [];
    let line = "";
    for (const c of clean(value)) {
      if (font.widthOfTextAtSize(line + c, 10) > width) {
        rows.push(line);
        line = "";
      }
      line += c;
    }
    return [...rows, line];
  }
  function table() {
    write("PIECE", 44);
    write("QTY", 325, 10, true);
    if (packing) write("SKU", 551, 10, true);
    else {
      write("UNIT PRICE", 430, 10, true);
      write("AMOUNT", 551, 10, true);
    }
    y -= 12;
    rule();
    y -= 22;
  }
  start();
  write("DELIVER TO", 44, 9);
  y -= 19;
  for (const line of wrap(destination(order.shipping_address), 490)) {
    space(15);
    write(line, 44);
    y -= 15;
  }
  y -= 26;
  space(100);
  table();
  for (const item of order.order_items) {
    const rows = wrap(
      [item.product_name, item.color, item.size].join(" · "),
      245,
    );
    if (y - rows.length * 15 < 70) {
      space(1000);
      table();
    }
    write(String(item.quantity), 325, 10, true);
    if (packing) write("sku" in item ? String(item.sku) : "", 551, 10, true);
    else {
      write(amount(item.price), 430, 10, true);
      write(amount(item.price * item.quantity), 551, 10, true);
    }
    for (const row of rows) {
      space(16);
      write(row, 44);
      y -= 15;
    }
    y -= 12;
  }
  if (packing) {
    space(55);
    rule();
    y -= 24;
    write(
      "Total pieces  " + order.order_items.reduce((n, i) => n + i.quantity, 0),
      44,
    );
    write("Packed by  ____________________", 551, 10, true);
    return pdf.save();
  }
  space(175);
  rule();
  y -= 24;
  for (const [label, n] of Object.entries({
    Subtotal: order.subtotal,
    Discount: -order.discount,
    Delivery: order.shipping,
    ...(order.included_tax != null
      ? { "Included tax": order.included_tax }
      : { "Additional tax": order.tax }),
    Total: order.total,
  })) {
    const size = label === "Total" ? 14 : 10;
    write(label, 320, size);
    write(amount(n), 551, size, true);
    y -= 24;
  }
  write(
    "Prices include tax. This document records the original test purchase.",
    44,
    9,
  );
  return pdf.save();
}

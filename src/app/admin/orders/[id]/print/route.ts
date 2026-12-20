import { z } from "zod";
import { adminSession } from "@/server/queries/settings";
import { audited, detail } from "@/server/queries/owner";
import { invoice } from "@/server/invoice";
import { canInvoice } from "@/lib/order";
export async function GET(
  request: Request,
  { params }: RouteContext<"/admin/orders/[id]/print">,
) {
  const db = await adminSession();
  if (!db) return new Response(null, { status: 403 });
  const id = z.uuid().safeParse((await params).id);
  const doc = z
    .enum(["packing", "invoice"])
    .safeParse(new URL(request.url).searchParams.get("doc"));
  if (!id.success || !doc.success) return new Response(null, { status: 400 });
  const order = await detail(db, id.data);
  if (!order || (doc.data === "invoice" && !canInvoice(order)))
    return new Response(null, { status: 404 });
  await audited(
    db,
    doc.data === "packing" ? "packing.print" : "invoice.print",
    id.data,
  );
  const file = await invoice(order, doc.data === "packing");
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'inline; filename="Fabrique-' + doc.data + "-" + order.id + '.pdf"',
    },
  });
}

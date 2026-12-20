import { customerOrder } from "@/server/queries/account";
import { canInvoice } from "@/lib/order";
import { invoice } from "@/server/invoice";
export async function GET(
  _: Request,
  { params }: RouteContext<"/account/orders/[id]/invoice">,
) {
  const order = await customerOrder((await params).id);
  if (!order || !canInvoice(order)) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(await invoice(order)), {
    headers: {
      "Content-Type": "application/pdf",
      "Cache-Control": "private, no-store",
      "Content-Disposition":
        'attachment; filename="Fabrique-' + order.id + '.pdf"',
    },
  });
}

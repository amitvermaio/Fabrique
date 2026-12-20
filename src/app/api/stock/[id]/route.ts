import { z } from "zod";
import { stockFor } from "@/server/queries/product";
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/stock/[id]">,
) {
  const id = z.uuid().safeParse((await params).id);
  if (!id.success) return Response.json([], { status: 400 });
  try {
    return Response.json(await stockFor(id.data), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return Response.json([], { status: 503 });
  }
}

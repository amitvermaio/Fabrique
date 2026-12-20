import { z } from "zod";
import { returnPhoto } from "@/server/queries/returnPhoto";
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/returns/[id]/[index]">,
) {
  const parsed = z
    .object({ id: z.uuid(), index: z.enum(["0", "1", "2"]) })
    .safeParse(await params);
  const photo =
    parsed.success &&
    (await returnPhoto(parsed.data.id, Number(parsed.data.index)));
  return photo
    ? new Response(photo, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
          "X-Content-Type-Options": "nosniff",
        },
      })
    : new Response(null, { status: 404 });
}

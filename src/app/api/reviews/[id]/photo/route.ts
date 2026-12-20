import { z } from "zod";
import { approvedPhoto } from "@/server/queries/community";
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/reviews/[id]/photo">,
) {
  const id = z.uuid().safeParse((await params).id);
  const file = id.success && (await approvedPhoto(id.data));
  return file
    ? new Response(file, {
        headers: {
          "Content-Type": "image/webp",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}

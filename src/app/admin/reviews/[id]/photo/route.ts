import { reviewPhoto } from "@/server/queries/reviewPhoto";
export async function GET(
  _: Request,
  { params }: RouteContext<"/admin/reviews/[id]/photo">,
) {
  const photo = await reviewPhoto((await params).id);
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

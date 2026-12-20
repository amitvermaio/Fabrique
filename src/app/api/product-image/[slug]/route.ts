import sharp from "sharp";
import { join } from "node:path";
import { productBySlug } from "@/server/queries/product";
export async function GET(
  _: Request,
  { params }: RouteContext<"/api/product-image/[slug]">,
) {
  const { demoPhoto } = await productBySlug((await params).slug);
  if (!demoPhoto) return new Response(null, { status: 404 });
  const { sheet, index } = demoPhoto;
  const source = sharp(join(process.cwd(), "public", sheet));
  const meta = await source.metadata();
  const width = Math.floor(meta.width / 5),
    height = Math.floor(meta.height / 2);
  const image = await source
    .extract({
      width,
      height,
      left: (index % 5) * width,
      top: Math.floor(index / 5) * height,
    })
    .webp()
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public,max-age=3600",
    },
  });
}

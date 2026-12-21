import { getHome } from "@/server/queries/home";
export async function GET() {
  try {
    const { products } = await getHome();
    return Response.json(products, {
      headers: { "Cache-Control": "public,max-age=30" },
    });
  } catch {
    return Response.json([], {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

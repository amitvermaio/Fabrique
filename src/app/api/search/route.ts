import { matches } from "@/server/queries/matches";
import { querySchema } from "@/schemas/catalog";
export async function GET(request: Request) {
  const term = querySchema.safeParse(
    new URL(request.url).searchParams.get("q"),
  );
  if (!term.success) return Response.json([], { status: 400 });
  try {
    return Response.json(await matches(term.data, 6), {
      headers: { "Cache-Control": "public, max-age=30" },
    });
  } catch {
    return Response.json([], { status: 503 });
  }
}

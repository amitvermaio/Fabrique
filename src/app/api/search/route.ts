import { permit } from "@/server/rateLimit";
import { matches } from "@/server/queries/matches";
import { querySchema } from "@/schemas/catalog";
export async function GET(request: Request) {
  const term = querySchema.safeParse(
    new URL(request.url).searchParams.get("q"),
  );
  if (!term.success) return Response.json([], { status: 400 });
  if (!(await permit("search")))
    return Response.json([], {
      status: 429,
      headers: { "Retry-After": "60", "Cache-Control": "no-store" },
    });
  try {
    return Response.json(await matches(term.data, 6), {
      headers: { "Cache-Control": "public, max-age=30" },
    });
  } catch {
    return Response.json([], { status: 503 });
  }
}

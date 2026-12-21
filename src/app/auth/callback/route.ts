import { permit } from "@/server/rateLimit";
import { NextResponse, type NextRequest } from "next/server";
import { callbackSchema } from "@/schemas/auth";
import { serverClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || request.nextUrl.origin;
  const parsed = callbackSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  let path = "/login?error=callback";
  if (parsed.success && (await permit("auth"))) {
    try {
      const client = await serverClient();
      const { error } = await client.auth.exchangeCodeForSession(
        parsed.data.code,
      );
      if (!error)
        path = parsed.data.flow === "reset" ? "/reset-password" : "/account";
    } catch {
      path = "/login?error=callback";
    }
  }
  const response = NextResponse.redirect(new URL(path, site));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

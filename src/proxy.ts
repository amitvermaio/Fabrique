import type { NextRequest } from "next/server";
import { refreshSession } from "@/lib/supabase/middleware";

export function proxy(request: NextRequest) {
  return refreshSession(request);
}
export const config = {
  matcher: [
    "/((?!api/webhooks/stripe|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|jpeg|webp|gif|avif)$).*)",
  ],
};

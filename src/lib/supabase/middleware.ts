import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { isAdmin, isBlocked } from "@/server/queries/admin";
import { publicConfig } from "./config";

export async function refreshSession(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const admin = path === "/admin" || path.startsWith("/admin/");
  const protectedPage =
    admin ||
    path === "/account" ||
    path.startsWith("/account/") ||
    path === "/reset-password";
  const login = () => NextResponse.redirect(new URL("/login", request.url));
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return protectedPage ? login() : NextResponse.next();

  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-")))
    return protectedPage ? login() : NextResponse.next();
  const { url, key } = publicConfig();
  let response = NextResponse.next({ request });
  const client = createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        for (const { name, value } of values) request.cookies.set(name, value);
        const next = NextResponse.next({ request });
        for (const cookie of response.cookies.getAll())
          next.cookies.set(cookie);
        for (const { name, value, options } of values)
          next.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers))
          next.headers.set(name, value);
        next.headers.set("Cache-Control", "private, no-store");
        response = next;
      },
    },
  });
  const { data } = await client.auth.getClaims();
  const id = data?.claims.sub;
  if (id && !admin && (await isBlocked(client, id))) {
    await client.auth.signOut({ scope: "local" });
    const redirect = NextResponse.redirect(
      new URL("/login?error=blocked", request.url),
    );
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    return redirect;
  }
  if (protectedPage && (!id || (admin && !(await isAdmin(client, id))))) {
    const redirect = id
      ? NextResponse.redirect(new URL("/account", request.url))
      : login();
    for (const cookie of response.cookies.getAll())
      redirect.cookies.set(cookie);
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }
  return response;
}

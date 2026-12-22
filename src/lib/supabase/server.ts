import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { publicConfig } from "./config";

export async function serverClient() {
  // Supabase reads the clock for session expiry as soon as the client starts.
  await io();
  const { url, key } = publicConfig();
  const jar = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          for (const { name, value, options } of values)
            jar.set(name, value, options);
        } catch (error) {
          // Server Components cannot set cookies. The proxy refreshes these before render.
          if (!(
            error instanceof Error &&
            error.message.includes("Cookies can only be modified")
          ))
            throw error;
        }
      },
    },
  });
}

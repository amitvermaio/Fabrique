import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { publicConfig } from "./config";

// Bypasses RLS. Call only after authorization or verified webhook validation.
export function serviceClient() {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) throw new Error("Missing Supabase service credentials");
  return createClient<Database>(publicConfig().url, secret, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

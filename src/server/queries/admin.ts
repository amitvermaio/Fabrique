import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function isAdmin(
  client: SupabaseClient<Database>,
  userId: string,
) {
  const { data } = await client
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();
  return data?.role === "admin";
}
export async function isBlocked(db: SupabaseClient<Database>, id: string) {
  const { data, error } = await db
    .from("profiles")
    .select("blocked")
    .eq("id", id)
    .single();
  if (error) throw Error("Unable to verify account");
  return data.blocked;
}

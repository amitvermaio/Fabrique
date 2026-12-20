import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./publicClient";
import { serviceClient } from "@/lib/supabase/admin";
export async function storeInfo() {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  const { data, error } = await publicClient().rpc("store_info").single();
  if (error) throw error;
  return data;
}
export async function replyAddress() {
  const { data } = await serviceClient()
    .from("store_settings")
    .select("reply_email")
    .single();
  return data?.reply_email || undefined;
}

import "server-only";
import { cacheTag, cacheLife } from "next/cache";
import { serviceClient } from "@/lib/supabase/admin";
import { coPurchases } from "@/lib/discovery";
import { getHome } from "./home";
export async function pairings(id: string) {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { frequent: [], also: [] };
  const [{ products }, pairs] = await Promise.all([
    getHome(),
    serviceClient().rpc("purchase_pairs", { source_id: id }),
  ]);
  return coPurchases(products, pairs.data ?? []);
}

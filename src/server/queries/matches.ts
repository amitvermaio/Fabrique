import { publicClient } from "./publicClient";
import { querySchema } from "@/schemas/catalog";
export async function matches(raw: unknown, limit = 1000) {
  const term = querySchema.safeParse(raw);
  if (!term.success) return [];
  const { data, error } = await publicClient()
    .rpc("catalog_matches", { term: term.data })
    .limit(limit)
    .abortSignal(AbortSignal.timeout(7000));
  if (error) throw new Error("Search unavailable");
  return data;
}

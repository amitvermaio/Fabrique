import "server-only";
import { requireOwner } from "./owner";
import { search } from "@/schemas/management";
export async function inbox(raw: unknown) {
  const db = await requireOwner();
  const { page } = search.parse(raw);
  const { data, count, error } = await db
    .rpc("contact_inbox", {}, { count: "exact" })
    .range((page - 1) * 20, page * 20 - 1);
  if (error) throw error;
  return { rows: data, page, pages: Math.ceil((count ?? 0) / 20) };
}

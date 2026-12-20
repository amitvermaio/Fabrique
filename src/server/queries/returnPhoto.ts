import "server-only";
import { identity } from "./checkout";
import { serviceClient } from "@/lib/supabase/admin";
import { isAdmin } from "./admin";
export async function returnPhoto(id: string, index: number) {
  const { db, user } = await identity();
  if (!user) return null;
  const { data } = await db
    .from("returns")
    .select("photo_paths,order_items!inner(orders!inner(user_id))")
    .eq("id", id)
    .maybeSingle();
  const path = data?.photo_paths[index];
  if (!data || !path) return null;
  if (
    data.order_items.orders.user_id !== user.id &&
    !(await isAdmin(db, user.id))
  )
    return null;
  return (await serviceClient().storage.from("fabrique-returns").download(path))
    .data;
}

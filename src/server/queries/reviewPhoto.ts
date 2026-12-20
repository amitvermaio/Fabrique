import { serviceClient } from "@/lib/supabase/admin";
import { adminSession } from "./settings";
import { record } from "./management";
import { z } from "zod";
export async function reviewPhoto(raw: string) {
  const db = await adminSession();
  const id = z.uuid().safeParse(raw);
  if (!db || !id.success) return null;
  const { data } = await db
    .from("reviews")
    .select("photo_path")
    .eq("id", id.data)
    .maybeSingle();
  if (!data?.photo_path) return null;
  await record(db, "reviews", "view", id.data);
  return (
    await serviceClient()
      .storage.from("fabrique-reviews")
      .download(data.photo_path)
  ).data;
}

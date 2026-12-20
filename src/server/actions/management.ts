"use server";
import { z } from "zod";
import { updateTag, revalidatePath } from "next/cache";
import { adminSession } from "@/server/queries/settings";
import { batchSchema, management } from "@/schemas/management";
import { catalogAsset } from "@/lib/catalogMedia";
import { parseCatalog } from "@/server/catalogCsv";
type Result = { ok: true; data: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
function refresh() {
  updateTag("catalog");
  revalidatePath("/admin", "layout");
}
function message(reason: string) {
  return ["Stale variant", "Stale product"].includes(reason)
    ? "Another update was saved. Reload before editing."
    : reason === "Stock reserved"
      ? "Pending orders have reserved these units."
      : reason === "Reason required"
        ? "Give a reason for the stock change."
        : "Unable to save. Check the values and current status.";
}
export async function manage(form: FormData): Promise<Result> {
  const db = await adminSession();
  if (!db) return fail("Admin required.");
  const parsed = management.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { op, ...fields } = parsed.data;
  const { error } = await db.rpc("manage_store", { op, fields });
  if (error) return fail(message(error.message));
  refresh();
  return { ok: true, data: "Changes saved" };
}
export async function commitCatalog(raw: unknown): Promise<Result> {
  const db = await adminSession();
  if (!db) return fail("Admin required.");
  let input = raw;
  if (raw instanceof FormData) {
    const file = z.file().max(850000).safeParse(raw.get("csv"));
    if (!file.success) return fail("Select a CSV under 850 KB.");
    try {
      input = parseCatalog(await file.data.text());
    } catch {
      return fail(
        "Invalid CSV. Check the exported headers and repeated product fields.",
      );
    }
  }
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return fail(issue.path.join(".") + " · " + issue.message);
  }
  if (
    parsed.data.some(
      (p) =>
        p.images.some((url) => !catalogAsset(url)) ||
        (p.model && !catalogAsset(p.model, true)),
    )
  )
    return fail("Use uploaded catalog media or approved Unsplash images.");
  const { data, error } = await db.rpc("save_catalog", { batch: parsed.data });
  if (error)
    return fail(
      error.code === "23505"
        ? "Slug, SKU or size/color combination already exists."
        : message(error.message),
    );
  refresh();
  return { ok: true, data };
}

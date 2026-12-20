"use server";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { requestSchema, type AccountResult } from "@/schemas/account";
import { serviceClient } from "@/lib/supabase/admin";
import { identity } from "@/server/queries/checkout";
import { customerOrder } from "@/server/queries/account";

const fail = (error: string) => ({ ok: false as const, error });
export async function requestReturn(form: FormData): Promise<AccountResult> {
  const raw = {
    order: form.get("order"),
    kind: form.get("kind"),
    reason: form.get("reason"),
    items: form
      .getAll("item")
      .map((id) => ({ id, quantity: form.get("qty-" + id) })),
    photos: form.getAll("photos").filter((f) => f instanceof File && f.size),
  };
  const p = requestSchema.safeParse(raw);
  if (!p.success) return fail(p.error.issues[0].message);
  const { order, kind, reason, items, photos } = p.data;
  const { user } = await identity();
  if (!user) return fail("Please sign in again.");
  const o = await customerOrder(order);
  if (
    !o ||
    o.status !== "delivered" ||
    !items.every((i) =>
      o.order_items.some(
        (row) =>
          row.id === i.id &&
          row.quantity >= i.quantity &&
          !row.returns.some((r) => r.status !== "rejected"),
      ),
    )
  )
    return fail(
      "Check selected items and quantities. Only delivered items without an existing request are eligible.",
    );
  const db = serviceClient();
  const bucket = db.storage.from("fabrique-returns");
  const paths: string[] = [];
  try {
    for (const photo of photos) {
      const bytes = await sharp(await photo.arrayBuffer(), {
        limitInputPixels: 24000000,
      })
        .rotate()
        .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      const path = user.id + "/" + crypto.randomUUID() + ".webp";
      const { error } = await bucket.upload(path, bytes, {
        contentType: "image/webp",
      });
      if (error) throw error;
      paths.push(path);
    }
    const result = await db.rpc("request_returns", {
      owner_id: user.id,
      oid: order,
      reason_text: reason,
      kind,
      items,
      photos: paths,
    });
    if (result.error) throw result.error;
  } catch {
    if (paths.length) await bucket.remove(paths);
    return fail(
      "Could not submit. Check your images and refresh the order before retrying.",
    );
  }
  revalidatePath("/account/orders/" + order);
  return {
    ok: true,
    data: "Request received for review. No refund has been issued yet.",
  };
}

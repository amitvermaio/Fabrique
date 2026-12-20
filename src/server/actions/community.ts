"use server";
import { isBlocked } from "@/server/queries/admin";
import sharp from "sharp";
import { serverClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/admin";
import { publicClient } from "@/server/queries/publicClient";
import { contribution } from "@/schemas/community";

type Result = { ok: true; data: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
export async function contribute(form: FormData): Promise<Result> {
  const photo = form.get("photo");
  const parsed = contribution.safeParse({
    ...Object.fromEntries(form),
    photo: photo instanceof File && photo.size ? photo : undefined,
  });
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const input = parsed.data;
  const db = await serverClient();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user || (await isBlocked(db, user.id)))
    return fail("Sign in to contribute.");
  const user_id = user.id;
  const read = publicClient();
  if (input.kind === "vote") {
    const { data } = await read
      .from("reviews")
      .select("id")
      .eq("id", input.id)
      .maybeSingle();
    if (!data) return fail("Review unavailable.");
    const votes = db.from("review_helpful_votes");
    const row = { user_id, review_id: data.id };
    const { error } =
      input.vote === "add"
        ? await votes.insert(row)
        : await votes.delete().match(row);
    if (error && error.code !== "23505") return fail("Could not update vote.");
    return {
      ok: true,
      data: input.vote === "add" ? "Marked helpful" : "Vote removed",
    };
  }
  const { body, id } = input;
  const success: Result = {
    ok: true,
    data: "Thank you. Your post is awaiting moderation.",
  };
  if (input.kind === "answer") {
    const { data } = await read
      .from("questions")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (!data) return fail("Question unavailable.");
    const { error } = await db
      .from("answers")
      .insert({ user_id, question_id: id, body });
    return error ? fail("Could not submit answer.") : success;
  }
  const { data } = await read
    .from("products")
    .select("id")
    .eq("id", id)
    .eq("published", true)
    .maybeSingle();
  if (!data) return fail("Product unavailable.");
  const row = { user_id, product_id: id, body };
  if (input.kind === "question") {
    const { error } = await db.from("questions").insert(row);
    return error ? fail("Could not submit question.") : success;
  }
  const review = { ...row, rating: input.rating, display_name: input.name };
  const duplicate = "You have already reviewed this product.";
  if (!input.photo) {
    const { error } = await db.from("reviews").insert(review);
    return error
      ? fail(error.code === "23505" ? duplicate : "Could not submit review.")
      : success;
  }
  const service = serviceClient();
  const storage = service.storage.from("fabrique-reviews");
  const path = user_id + "/" + crypto.randomUUID() + ".webp";
  try {
    const image = await sharp(await input.photo.arrayBuffer(), {
      limitInputPixels: 24000000,
    })
      .rotate()
      .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer();
    const upload = await storage.upload(path, image, {
      contentType: "image/webp",
    });
    if (upload.error) return fail("Photo upload failed. Try a smaller photo.");
  } catch {
    return fail("Choose a valid photo up to 24 megapixels.");
  }
  // The restricted photo column can only be written after authentication and a public product lookup.
  const { error } = await service
    .from("reviews")
    .insert({ ...review, approved: false, photo_path: path });
  if (error) {
    await storage.remove([path]);
    return fail(error.code === "23505" ? duplicate : "Could not save review.");
  }
  return success;
}

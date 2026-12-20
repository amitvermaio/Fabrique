import "server-only";
import { serverClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/admin";
import { publicClient } from "./publicClient";

export async function community(product: string) {
  const db = publicClient();
  const auth = await serverClient();
  const [
    reviews,
    questions,
    counts,
    {
      data: { user },
    },
  ] = await Promise.all([
    db
      .from("reviews")
      .select(
        "id,rating,body,display_name,verified_purchase,created_at,photo_path",
      )
      .eq("product_id", product)
      .eq("approved", true)
      .order("created_at", { ascending: false }),
    db
      .from("questions")
      .select("id,body,answers(id,body)")
      .eq("product_id", product)
      .eq("approved", true)
      .order("created_at", { ascending: false }),
    db.rpc("review_vote_counts", { product }),
    auth.auth.getUser(),
  ]);
  if (reviews.error || questions.error || counts.error)
    throw Error("Community unavailable");
  const mine =
    user && reviews.data.length
      ? await auth
          .from("review_helpful_votes")
          .select("review_id")
          .eq("user_id", user.id)
          .in(
            "review_id",
            reviews.data.map((r) => r.id),
          )
      : null;
  if (mine?.error) throw Error("Votes unavailable");
  return {
    signedIn: !!user,
    questions: questions.data,
    reviews: reviews.data.map(({ photo_path, ...r }) => ({
      ...r,
      photo: !!photo_path,
      voted: !!mine?.data.some((x) => x.review_id === r.id),
      votes: counts.data.find((x) => x.review_id === r.id)?.votes ?? 0,
    })),
  };
}
export type CommunityData = Awaited<ReturnType<typeof community>>;
export async function approvedPhoto(id: string) {
  const { data } = await publicClient()
    .from("reviews")
    .select("photo_path")
    .eq("approved", true)
    .eq("id", id)
    .maybeSingle();
  if (!data?.photo_path) return null;
  return (
    await serviceClient()
      .storage.from("fabrique-reviews")
      .download(data.photo_path)
  ).data;
}

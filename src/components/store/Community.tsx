"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CatalogImage } from "./CatalogImage";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { contribute } from "@/server/actions/community";
import type { CommunityData } from "@/server/queries/community";
import { Modal } from "./Modal";

function Post({
  kind,
  id,
  signedIn,
  voted,
  votes,
}: {
  kind: "answer" | "question" | "review" | "vote";
  id: string;
  signedIn: boolean;
  voted?: boolean;
  votes?: number;
}) {
  const [pending, start] = useTransition();
  const [message, set] = useState("");
  const router = useRouter();
  const label =
    kind === "vote"
      ? "Helpful (" + votes + ")"
      : kind === "review"
        ? "Write a review"
        : kind === "answer"
          ? "Answer"
          : "Ask a question";
  if (!signedIn)
    return (
      <Link
        href="/login"
        className="inline-block py-3 text-sm underline underline-offset-4"
      >
        Sign in to{" "}
        {kind === "vote" ? "mark helpful (" + votes + ")" : label.toLowerCase()}
      </Link>
    );
  function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    data.set("kind", kind);
    data.set("id", id);
    data.set("vote", voted ? "remove" : "add");
    set("");
    start(async () => {
      try {
        const result = await contribute(data);
        if (result.ok) {
          form.reset();
          set(result.data);
          toast.success(result.data);
          if (kind === "vote") router.refresh();
        } else {
          set(result.error);
          toast.error(result.error);
        }
      } catch {
        set("Could not send. Check the file size and connection.");
      }
    });
  }
  const form = (
    <form
      className="grid gap-3 py-3 text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        submit(e.currentTarget);
      }}
    >
      {kind === "review" && (
        <>
          <label>
            Display name
            <input
              className="block w-full border p-3"
              name="name"
              required
              maxLength={60}
            />
          </label>
          <label>
            Rating{" "}
            <select
              className="border bg-background p-2"
              name="rating"
              required
              defaultValue=""
            >
              <option value="">Choose stars</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} stars
                </option>
              ))}
            </select>
          </label>
          <label>
            Optional photo · JPG, PNG or WebP up to 750 KB
            <input
              name="photo"
              type="file"
              className="block w-full py-2 file:mr-3 file:bg-muted file:p-2"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) =>
                e.target.setCustomValidity(
                  (e.target.files?.[0]?.size ?? 0) > 750000
                    ? "Choose a photo smaller than 750 KB."
                    : "",
                )
              }
            />
          </label>
        </>
      )}
      {kind !== "vote" && (
        <label className="capitalize">
          {kind}
          <textarea
            name="body"
            required
            className="mt-2 block w-full border p-3"
            maxLength={2000}
          />
        </label>
      )}
      <Button
        className="justify-self-start"
        disabled={pending}
        variant={kind === "vote" ? "outline" : "default"}
        aria-pressed={kind === "vote" ? voted : undefined}
      >
        {kind === "vote" ? label : "Submit " + kind}
      </Button>
      <p role="status">{message}</p>
    </form>
  );
  return kind === "vote" ? (
    form
  ) : (
    <details className="py-3">
      <summary className="cursor-pointer text-sm underline underline-offset-4">
        {label}
      </summary>
      {form}
    </details>
  );
}

export function Community({ id, data }: { id: string; data: CommunityData }) {
  const { reviews, questions, signedIn } = data;
  const [sort, set] = useState("recent");
  const ordered = [...reviews].sort((a, b) =>
    sort === "helpful"
      ? b.votes - a.votes
      : sort === "high"
        ? b.rating - a.rating
        : sort === "low"
          ? a.rating - b.rating
          : 0,
  );
  return (
    <section
      id="reviews"
      className="mx-gutter grid gap-10 border-y py-section lg:grid-cols-[1fr_2fr]"
    >
      <div>
        <h2 className="font-display text-4xl">Customer reviews</h2>
        {!!reviews.length && (
          <>
            <p className="my-5 text-lg">
              {(
                reviews.reduce((a, b) => a + b.rating, 0) / reviews.length
              ).toFixed(1)}{" "}
              out of 5 · {reviews.length}{" "}
              {reviews.length === 1 ? "review" : "reviews"}
            </p>
            {[5, 4, 3, 2, 1].map((n) => {
              const count = reviews.filter((r) => r.rating === n).length;
              return (
                <div
                  key={n}
                  className="flex max-w-sm items-center gap-3 py-1 text-sm"
                >
                  {n} ★{" "}
                  <span className="h-1 flex-1 bg-muted">
                    <span
                      className="block h-full bg-foreground"
                      style={{ width: (100 * count) / reviews.length + "%" }}
                    />
                  </span>
                  {count}
                </div>
              );
            })}
          </>
        )}
        <Post kind="review" id={id} signedIn={signedIn} />
      </div>
      <div>
        {reviews.length ? (
          <select
            aria-label="Sort reviews"
            className="mb-5 border bg-background p-3 text-sm"
            value={sort}
            onChange={(e) => set(e.target.value)}
          >
            <option value="recent">Newest first</option>
            <option value="helpful">Most helpful</option>
            <option value="high">Highest rated</option>
            <option value="low">Lowest rated</option>
          </select>
        ) : (
          <p>No reviews yet. Share how this piece fits.</p>
        )}
        {ordered.map((r) => (
          <article key={r.id} className="border-t pt-6 break-words">
            <p className="flex flex-wrap gap-3 text-sm">
              <strong>{r.display_name}</strong>
              {r.verified_purchase && <span>✓ Verified purchase</span>}
              <time dateTime={r.created_at}>{r.created_at.slice(0, 10)}</time>
            </p>
            <p
              className="my-2 tracking-widest"
              aria-label={r.rating + " stars"}
            >
              {"★".repeat(r.rating) + "☆".repeat(5 - r.rating)}
            </p>
            <p>{r.body}</p>
            {r.photo && (
              <Modal
                title="Review photo"
                trigger={
                  <button className="relative mt-3 size-[90px]">
                    <CatalogImage
                      unoptimized
                      src={"/api/reviews/" + r.id + "/photo"}
                      sizes="90px"
                      className="object-cover"
                      alt="Open review photo"
                    />
                  </button>
                }
              >
                <div className="relative aspect-square w-full">
                  <CatalogImage
                    unoptimized
                    src={"/api/reviews/" + r.id + "/photo"}
                    sizes="(max-width: 900px) 100vw, 900px"
                    className="object-contain"
                    alt="Customer photo"
                  />
                </div>
              </Modal>
            )}
            <Post
              kind="vote"
              id={r.id}
              signedIn={signedIn}
              voted={r.voted}
              votes={r.votes}
            />
          </article>
        ))}
      </div>
      <div>
        <h2 className="font-display text-4xl">Questions &amp; answers</h2>
        <Post kind="question" id={id} signedIn={signedIn} />
      </div>
      <div>
        {!questions.length && (
          <p>No questions yet. Ask about fit, fabric or styling.</p>
        )}
        {questions.map((q) => (
          <article className="border-t py-5 break-words" key={q.id}>
            <strong>{q.body}</strong>
            {q.answers.map((a) => (
              <p className="mt-3 border-l pl-4" key={a.id}>
                {a.body}
              </p>
            ))}
            <Post kind="answer" id={q.id} signedIn={signedIn} />
          </article>
        ))}
      </div>
    </section>
  );
}

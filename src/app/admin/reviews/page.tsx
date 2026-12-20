import { Registry } from "@/components/admin/Registry";
import { moderation } from "@/server/queries/management";
import { ManageForm } from "@/components/admin/ManageForm";
import { stamp, title } from "@/lib/admin";
import { Badge } from "@/components/admin/Report";
export default async function Reviews({
  searchParams,
}: PageProps<"/admin/reviews">) {
  const data = await moderation(await searchParams);
  return (
    <Registry
      heading="Reviews & Q&A"
      path="reviews"
      page={data}
      options={["pending", "reviews", "questions", "answers"]}
    >
      {data.rows.map((r) => (
        <article
          key={r.id}
          className="flex flex-wrap items-center justify-between gap-4 py-6"
        >
          <div className="min-w-0 max-w-2xl space-y-2 wrap-anywhere">
            <p className="text-muted-foreground">
              {title(r.table)} · {stamp(r.created_at)}{" "}
              <Badge value={r.approved ? "published" : "hidden"} />
            </p>
            <strong>
              {r.table === "answers"
                ? r.questions.products.name
                : r.products.name}
            </strong>
            {r.table === "answers" && (
              <p className="border-l-2 pl-3">{r.questions.body}</p>
            )}
            {r.table === "reviews" && (
              <p>
                {r.rating} / 5 · {r.display_name}{" "}
                {r.photo_path && (
                  <a
                    className="underline"
                    href={"/admin/reviews/" + r.id + "/photo"}
                    target="_blank"
                    rel="noopener"
                  >
                    Inspect photo
                  </a>
                )}
              </p>
            )}
            <p>{r.body}</p>
          </div>
          <ManageForm
            label={r.approved ? "Hide" : "Approve"}
            fields={{
              op: "moderate",
              id: r.id,
              table: r.table,
              approved: !r.approved,
            }}
          />
        </article>
      ))}
    </Registry>
  );
}

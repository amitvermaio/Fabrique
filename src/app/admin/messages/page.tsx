import { inbox } from "@/server/queries/messages";
import { Pager } from "@/components/admin/Report";
import { stamp } from "@/lib/admin";
export default async function Page({
  searchParams,
}: PageProps<"/admin/messages">) {
  const { rows, page, pages } = await inbox(await searchParams);
  return (
    <>
      <h1 className="font-display text-5xl">Support inbox</h1>
      {!rows.length && <p>No messages on this page.</p>}
      {rows.map((r) => (
        <article key={r.id} className="space-y-2 border-t py-6 wrap-anywhere">
          <strong>{r.name}</strong> ·{" "}
          <a className="underline" href={"mailto:" + r.email}>
            {r.email}
          </a>
          <p className="text-muted-foreground">{stamp(r.created_at)}</p>
          <p className="whitespace-pre-wrap">{r.body}</p>
        </article>
      ))}
      <Pager
        page={page}
        pages={pages}
        href={(n) => "/admin/messages?page=" + n}
      />
    </>
  );
}

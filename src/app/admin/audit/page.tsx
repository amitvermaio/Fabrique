import { z } from "zod";
import { auditPage } from "@/server/queries/owner";
import { Pager } from "@/components/admin/Report";
import { stamp } from "@/lib/admin";
export default async function Audit({
  searchParams,
}: PageProps<"/admin/audit">) {
  const page = z.coerce
    .number()
    .int()
    .min(1)
    .max(100000)
    .catch(1)
    .parse((await searchParams).page);
  const { rows, total } = await auditPage(page);
  return (
    <>
      <h1 className="font-display text-5xl">Audit log</h1>
      <ol className="divide-y border-y">
        {rows.map((r) => (
          <li
            key={r.id}
            className="grid gap-2 py-4 wrap-anywhere md:grid-cols-3"
          >
            <div>
              <strong>{r.action}</strong>
              <p>{stamp(r.created_at)}</p>
            </div>
            <div>{r.profiles?.full_name ?? r.actor_id ?? "System"}</div>
            <div>
              {r.entity} {r.entity_id}
              {r.details && (
                <details>
                  <summary>Details</summary>
                  {JSON.stringify(r.details)}
                </details>
              )}
            </div>
          </li>
        ))}
      </ol>
      {!rows.length && <p>No audit entries on this page.</p>}
      <Pager
        page={page}
        pages={Math.ceil(total / 30)}
        href={(n) => "/admin/audit?page=" + n}
      />
    </>
  );
}

"use client";
import { useState } from "react";
import Link from "next/link";
import type { Row } from "@/server/queries/owner";
import { money } from "@/lib/catalog";
import { stamp } from "@/lib/admin";
import { Operations } from "./Operations";
import { Badge } from "./Report";
export function OrderTable({ rows }: { rows: Row[] }) {
  const [ids, setIds] = useState<string[]>([]);
  const selected = rows.filter((r) => ids.includes(r.id));
  return (
    <>
      {ids.length > 0 && (
        <div className="flex flex-wrap items-center gap-4 rounded bg-muted p-4">
          <strong>{ids.length} selected</strong>
          <Operations
            key={ids.join()}
            ids={ids}
            statuses={selected.map((r) => r.status)}
            done={() => setIds([])}
          />
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full whitespace-nowrap text-left [&_input]:size-4 [&_input]:accent-accent [&_td]:px-3 [&_td]:py-5 [&_th]:p-3 [&_th]:font-medium">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th>
                <input
                  type="checkbox"
                  aria-label="Select this page"
                  checked={ids.length === rows.length}
                  onChange={(e) =>
                    setIds(e.target.checked ? rows.map((r) => r.id) : [])
                  }
                />
              </th>
              {["Order", "Customer", "Status", "Payment", "Units", "Total"].map(
                (h) => (
                  <th key={h}>{h}</th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-y hover:bg-muted/50">
                <td>
                  <input
                    type="checkbox"
                    aria-label={"Select " + r.id}
                    checked={ids.includes(r.id)}
                    onChange={(e) =>
                      setIds(
                        e.target.checked
                          ? [...ids, r.id]
                          : ids.filter((id) => id !== r.id),
                      )
                    }
                  />
                </td>
                <td>
                  <Link
                    prefetch={false}
                    href={"/admin/orders/" + r.id}
                    className="font-medium text-accent underline underline-offset-4"
                  >
                    #{r.id.slice(0, 8)}
                  </Link>
                  <small className="mt-1 block text-muted-foreground">
                    {stamp(r.created_at)}
                  </small>
                </td>
                <td>
                  {r.customer}
                  <small className="block text-muted-foreground">
                    {r.email}
                  </small>
                </td>
                <td>
                  <Badge value={r.status} />
                </td>
                <td>
                  <Badge value={r.payment} />
                </td>
                <td>{r.units}</td>
                <td className="tabular-nums">{money(r.total, r.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

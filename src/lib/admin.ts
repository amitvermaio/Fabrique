import type { Metrics, Filters } from "@/schemas/admin";
export function rollup(m: Metrics) {
  const revenue = m.daily.reduce((n, r) => n + r.revenue, 0);
  return {
    revenue,
    orders: m.daily.reduce((n, r) => n + r.orders, 0),
    average: m.captured ? Math.round(revenue / m.captured) : 0,
    conversion: m.attempts
      ? ((100 * m.converted) / m.attempts).toFixed(1) + "%"
      : "—",
  };
}
export function sorting(sort: Filters["sort"]) {
  const column =
    sort === "customer" || sort === "status"
      ? sort
      : sort === "highest" || sort === "lowest"
        ? "total"
        : "created_at";
  return { column, ascending: sort !== "highest" && sort !== "newest" };
}
export function csvRow(values: (string | number | null)[]) {
  return (
    values
      .map((v) => {
        const value = String(v ?? "");
        const safe = /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'" + value : value;
        return '"' + safe.replaceAll('"', '""') + '"';
      })
      .join(",") + "\r\n"
  );
}
export const title = (text: string) =>
  text.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export const stamp = (value: string) =>
  new Date(value).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " IST";

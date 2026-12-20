import { adminSession } from "@/server/queries/settings";
import { record } from "@/server/queries/management";
import { exportProducts } from "@/server/queries/catalogAdmin";
import { catalogCsv } from "@/server/catalogCsv";
export async function GET() {
  const db = await adminSession();
  if (!db) return new Response(null, { status: 403 });
  await record(db, "products", "export");
  return new Response(catalogCsv(await exportProducts(db)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="fabrique-products.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}

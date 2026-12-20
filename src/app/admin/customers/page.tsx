import Link from "next/link";
import { Registry } from "@/components/admin/Registry";
import { customers } from "@/server/queries/management";
import { money } from "@/lib/catalog";
import { Badge } from "@/components/admin/Report";
export default async function Customers({
  searchParams,
}: PageProps<"/admin/customers">) {
  const data = await customers(await searchParams);
  return (
    <Registry
      heading="Customers"
      path="customers"
      page={data}
      options={["blocked"]}
    >
      {data.rows.map((c) => (
        <Link
          className="flex flex-wrap items-center gap-5 py-5 hover:bg-muted/50"
          prefetch={false}
          href={"/admin/customers/" + c.id}
          key={c.id}
        >
          <div className="min-w-0 grow wrap-anywhere">
            <strong className="text-accent underline">
              {c.full_name || "Customer"}
            </strong>
            <p>{c.email}</p>
          </div>
          {c.blocked && <Badge value="blocked" />}
          <span>{c.orders_count} orders</span>
          <div className="text-right">
            {money(c.lifetime, "INR")}
            <small className="block text-muted-foreground">
              Lifetime value
            </small>
          </div>
        </Link>
      ))}
    </Registry>
  );
}

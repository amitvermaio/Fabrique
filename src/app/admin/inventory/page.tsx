import Link from "next/link";
import { Registry } from "@/components/admin/Registry";
import { ManageForm } from "@/components/admin/ManageForm";
import { inventory } from "@/server/queries/catalogAdmin";
export default async function Inventory({
  searchParams,
}: PageProps<"/admin/inventory">) {
  const data = await inventory(await searchParams);
  return (
    <Registry
      heading="Inventory"
      path="inventory"
      page={data}
      options={["low", "empty"]}
    >
      {data.rows.map((v) => (
        <article
          key={v.id + v.updated_at}
          className="flex flex-wrap items-center justify-between gap-4 py-5"
        >
          <div>
            <Link
              prefetch={false}
              href={"/admin/products/" + v.products.id}
              className="underline"
            >
              {v.products.name}
            </Link>
            <p className="text-muted-foreground">
              {v.sku} · {v.size} · {v.color}
            </p>
            {v.stock <= v.low_stock_threshold && (
              <strong className="text-accent">
                {v.stock ? "Low stock" : "Sold out"} · {v.stock} left
              </strong>
            )}
          </div>
          <ManageForm
            fields={{ op: "inventory", id: v.id, version: v.updated_at }}
            label="Adjust"
          >
            <label>
              On hand
              <input
                required
                className="w-24"
                name="stock"
                type="number"
                min={0}
                defaultValue={v.stock}
              />
            </label>
            <label>
              Alert at
              <input
                required
                className="w-24"
                name="threshold"
                type="number"
                min={0}
                defaultValue={v.low_stock_threshold}
              />
            </label>
            <label>
              Reason
              <input
                name="reason"
                required
                maxLength={240}
                placeholder="Count, damage, delivery…"
              />
            </label>
          </ManageForm>
        </article>
      ))}
    </Registry>
  );
}

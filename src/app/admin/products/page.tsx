import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/admin/Report";
import { Registry } from "@/components/admin/Registry";
import { ManageForm } from "@/components/admin/ManageForm";
import { productList } from "@/server/queries/catalogAdmin";
export default async function Products({
  searchParams,
}: PageProps<"/admin/products">) {
  const data = await productList(await searchParams);
  return (
    <>
      <Registry
        path="products"
        heading="Products"
        options={["draft", "published", "archived"]}
        page={data}
        controls={
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" asChild>
              <a href="/admin/products/export" download>
                Export CSV
              </a>
            </Button>
            <Button asChild>
              <Link prefetch={false} href="/admin/products/new">
                New product
              </Link>
            </Button>
          </div>
        }
      >
        {data.rows.map((p) => (
          <article
            className="flex flex-wrap items-center justify-between gap-3 py-5"
            key={p.id}
          >
            <div className="min-w-0 grow wrap-anywhere">
              <Link
                prefetch={false}
                href={"/admin/products/" + p.id}
                className="font-medium text-accent underline"
              >
                {p.name}
              </Link>
              <p className="mt-1 text-muted-foreground">
                {p.brand} · {p.variants.length} variants ·{" "}
                {p.variants.reduce((n, v) => n + Number(v.stock), 0)} units
              </p>
            </div>
            <Badge value={p.state} />
            <Button asChild variant="link">
              <Link
                prefetch={false}
                href={"/admin/products/" + p.id + "?duplicate=1"}
              >
                Duplicate
              </Link>
            </Button>
            {p.state !== "archived" && (
              <ManageForm
                fields={{ op: "archive", id: p.id!, version: p.version! }}
                label="Archive"
                warning={"Remove " + p.name + " from the storefront?"}
              />
            )}
          </article>
        ))}
      </Registry>
      <details className="space-y-4 rounded-lg border p-5">
        <summary className="cursor-pointer font-medium">
          Bulk CSV import
        </summary>
        <p>
          Start with an export. Keep the ID and version fields for updates, or
          clear all four for new products. Use one row per variant with
          identical product fields and all variants present. Separate images
          with | and give a reason for stock changes. Prices are in INR.
        </p>
        <ManageForm
          upload
          fields={{}}
          label="Import CSV"
          warning="Apply all product and inventory changes in the file?"
        >
          <label className="block min-w-0 max-w-full">
            Up to 100 products · 850 KB
            <input
              className="mt-2 block w-full text-sm file:mr-3 file:min-h-11 file:cursor-pointer file:border file:border-input file:px-3 hover:file:bg-muted"
              type="file"
              required
              name="csv"
              accept=".csv"
            />
          </label>
        </ManageForm>
      </details>
    </>
  );
}

"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Panel } from "./Report";
import { blankVariant, productSchema, type Draft } from "@/schemas/management";
import { commitCatalog } from "@/server/actions/management";
type Props = { initial?: Draft; categories: { id: string; name: string }[] };
const variantLabels = {
  sku: "SKU",
  size: "Size",
  color: "Color",
  price: "Price ₹",
  compare: "Compare ₹",
  stock: "On hand",
  threshold: "Alert at",
};
export function ProductEditor({ initial, categories }: Props) {
  const [p, set] = useState<Draft>(
    initial ?? {
      name: "",
      slug: "",
      category: categories[0]?.id ?? "",
      brand: "Fabrique",
      description: "",
      seo_title: "",
      seo_description: "",
      images: [],
      model: "",
      state: "draft",
      variants: [blankVariant],
      reason: "",
    },
  );
  const [busy, work] = useState(""),
    [error, fail] = useState("");
  const router = useRouter();
  function edit(patch: Partial<Draft>) {
    set((prev) => ({ ...prev, ...patch }));
  }
  function move(index: number, delta: number) {
    const images = [...p.images];
    images.splice(index + delta, 0, ...images.splice(index, 1));
    edit({ images });
  }
  async function upload(files: File[], model = false) {
    if (!model && files.length + p.images.length > 12) {
      fail("Up to 12 images per product.");
      return;
    }
    fail("");
    try {
      for (const [i, file] of files.entries()) {
        work("Uploading " + (i + 1) + " of " + files.length);
        if (
          file.size > 10485760 ||
          model !== file.name.toLowerCase().endsWith(".glb")
        )
          throw Error("Check file type and size (10 MiB maximum).");
        const form = new FormData();
        form.set("file", file);
        const result = await fetch("/admin/products/media", {
          method: "POST",
          body: form,
        });
        if (!result.headers.get("content-type")?.includes("application/json"))
          throw Error("Unable to upload. Check the file size and session.");
        const data = await result.json();
        if (!result.ok || !data.ok) throw Error(data.error);
        if (model) edit({ model: data.data });
        else set((prev) => ({ ...prev, images: [...prev.images, data.data] }));
      }
      toast.success("Upload complete. Save the product to apply changes.");
    } catch (e) {
      fail(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      work("");
    }
  }
  async function save() {
    const parsed = productSchema.safeParse(p);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      fail(issue.path.join(" ") + " · " + issue.message);
      return;
    }
    work("Saving…");
    fail("");
    try {
      const r = await commitCatalog([p]);
      if (!r.ok) {
        fail(r.error);
        toast.error(r.error);
        return;
      }
      toast.success("Product saved");
      router.replace("/admin/products/" + r.data);
    } catch {
      fail("Unable to save. Check your connection.");
    } finally {
      work("");
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <fieldset
        disabled={!!busy}
        className="min-w-0 space-y-6 [&_input]:mt-1 [&_input]:w-full [&_input]:rounded [&_input]:border [&_input]:p-3 [&_select]:mt-1 [&_select]:w-full [&_select]:rounded [&_select]:border [&_select]:bg-background [&_select]:p-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-5xl">
            {initial?.id ? "Edit product" : "New product"}
          </h1>
          <label>
            Visibility
            <select
              value={p.state}
              onChange={(e) =>
                edit({ state: e.target.value as Draft["state"] })
              }
            >
              {["draft", "published", "archived"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <Panel heading="Product details">
          <div className="grid gap-4 sm:grid-cols-2">
            {(["name", "slug", "brand"] as const).map((k) => (
              <label key={k} className="capitalize">
                {k}
                <input
                  required
                  value={p[k]}
                  onChange={(e) => edit({ [k]: e.target.value })}
                />
              </label>
            ))}
            <label>
              Category
              <select
                required
                value={p.category}
                onChange={(e) => edit({ category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="sm:col-span-2">
              Description
              <textarea
                required
                rows={4}
                className="mt-1 w-full rounded border p-3"
                value={p.description}
                onChange={(e) => edit({ description: e.target.value })}
              />
            </label>
          </div>
        </Panel>
        <Panel heading="Media">
          <p>
            First image is the cover. Upload up to 12 images and one
            self-contained GLB, up to 10 MiB each. Catalog uploads have public
            URLs, including drafts.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {[false, true].map((model) => (
              <label key={String(model)}>
                {model ? "3D model" : "Product photos"}
                <input
                  type="file"
                  multiple={!model}
                  accept={
                    model
                      ? ".glb"
                      : "image/jpeg,image/png,image/webp,image/avif"
                  }
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    e.target.value = "";
                    if (files.length) void upload(files, model);
                  }}
                />
              </label>
            ))}
          </div>
          {p.model && (
            <div className="flex items-center gap-3">
              <a href={p.model} className="underline">
                View GLB
              </a>
              <Button
                variant="ghost"
                type="button"
                onClick={() => edit({ model: "" })}
              >
                Remove model
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-4">
            {p.images.map((url, i) => (
              <div key={url + i} className="w-40">
                <Image
                  width={160}
                  height={200}
                  src={url}
                  alt={"Image " + (i + 1)}
                  className="aspect-[4/5] w-full rounded object-cover"
                />
                <div className="flex items-center justify-between">
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label="Move earlier"
                    disabled={!i}
                    onClick={() => move(i, -1)}
                  >
                    ←
                  </Button>
                  <button
                    type="button"
                    onClick={() =>
                      edit({ images: p.images.filter((_, j) => i !== j) })
                    }
                  >
                    Remove
                  </button>
                  <Button
                    size="icon"
                    variant="ghost"
                    type="button"
                    aria-label="Move later"
                    disabled={i === p.images.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    →
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
        <Panel heading="Variants">
          {p.variants.map((v, i) => (
            <div
              key={v.id ?? i}
              className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4 xl:grid-cols-7"
            >
              {(
                Object.keys(variantLabels) as (keyof typeof variantLabels)[]
              ).map((k) => (
                <label key={k}>
                  {variantLabels[k]}
                  <input
                    required={k !== "compare"}
                    value={v[k]}
                    inputMode={
                      ["size", "color", "sku"].includes(k) ? "text" : "decimal"
                    }
                    onChange={(e) =>
                      edit({
                        variants: p.variants.map((r, j) =>
                          j === i ? { ...r, [k]: e.target.value } : r,
                        ),
                      })
                    }
                  />
                </label>
              ))}
              {!v.id && p.variants.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    edit({ variants: p.variants.filter((_, j) => j !== i) })
                  }
                >
                  Remove row
                </button>
              )}
            </div>
          ))}
          <Button
            variant="outline"
            type="button"
            onClick={() => edit({ variants: [...p.variants, blankVariant] })}
          >
            Add variant
          </Button>
          {p.id && (
            <label className="block">
              Reason for stock changes
              <input
                value={p.reason}
                maxLength={240}
                onChange={(e) => edit({ reason: e.target.value })}
              />
            </label>
          )}
        </Panel>
        <Panel heading="Search preview">
          <label className="block">
            SEO title
            <input
              maxLength={100}
              placeholder={p.name}
              value={p.seo_title}
              onChange={(e) => edit({ seo_title: e.target.value })}
            />
          </label>
          <label className="block">
            Meta description
            <input
              maxLength={320}
              placeholder={p.description}
              value={p.seo_description}
              onChange={(e) => edit({ seo_description: e.target.value })}
            />
          </label>
        </Panel>
      </fieldset>
      <div className="sticky bottom-0 z-10 mt-4 flex flex-wrap items-center justify-end gap-4 border-t bg-background py-4">
        <span role="alert">{error}</span>
        <Button disabled={!!busy}>{busy || "Save product"}</Button>
      </div>
    </form>
  );
}

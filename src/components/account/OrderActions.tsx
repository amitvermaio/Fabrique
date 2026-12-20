"use client";
import { returnUpload } from "@/lib/returnUpload";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useShopping } from "@/store/shopping";
import { requestReturn } from "@/server/actions/returns";
export function Reorder({
  quantities,
}: {
  quantities: Record<string, number>;
}) {
  const { ready, busy, send } = useShopping();
  const router = useRouter();
  return (
    <Button
      disabled={!ready || busy}
      onClick={async () => {
        if (await send({ type: "reorder", quantities })) {
          toast.success("Added to your cart at current prices");
          router.push("/cart");
        }
      }}
    >
      Reorder
    </Button>
  );
}
type Line = {
  id: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
};
export function ReturnForm({ order, lines }: { order: string; lines: Line[] }) {
  const [busy, setBusy] = useState(false);
  const [message, set] = useState("");
  return (
    <section className="mt-10">
      {!!lines.length && (
        <details className="border-y py-5">
          <summary className="cursor-pointer font-display text-3xl">
            Request a return or refund
          </summary>
          <form
            className="mt-6 grid max-w-xl gap-5 text-sm"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              setBusy(true);
              set("");
              try {
                const response = await requestReturn(await returnUpload(form));
                if (response.ok) {
                  form.reset();
                  set(response.data);
                  toast.success(response.data);
                } else {
                  set(response.error);
                  toast.error(response.error);
                }
              } catch {
                set("Could not send. Check the photo sizes and retry.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <input type="hidden" name="order" value={order} />
            <fieldset>
              <legend>Select items and quantities</legend>
              {lines.map((i) => (
                <div
                  className="mt-4 flex items-center justify-between gap-3"
                  key={i.id}
                >
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      className="size-4 shrink-0 accent-foreground"
                      name="item"
                      value={i.id}
                    />
                    {i.product_name} · {i.color} · {i.size}
                  </label>
                  <select
                    className="border bg-background p-2"
                    name={"qty-" + i.id}
                    aria-label={"Quantity for " + i.product_name + " " + i.size}
                  >
                    {Array.from({ length: i.quantity }, (_, k) => (
                      <option key={k}>{k + 1}</option>
                    ))}
                  </select>
                </div>
              ))}
            </fieldset>
            <label>
              Request type
              <select
                name="kind"
                className="mt-2 block w-full border bg-background p-3"
              >
                <option value="return">Return items</option>
                <option value="refund">Request a refund</option>
              </select>
            </label>
            <label>
              Reason
              <textarea
                required
                minLength={3}
                maxLength={1000}
                name="reason"
                className="mt-2 block min-h-24 w-full border p-3"
              />
            </label>
            <label>
              Optional photos · Up to three JPG, PNG or WebP files, 10 MB each
              <input
                className="mt-3 block w-full file:mr-3 file:bg-muted file:p-3"
                type="file"
                name="photos"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.setCustomValidity(
                    files.length > 3 || files.some((f) => f.size > 10000000)
                      ? "Select up to three photos, each 10 MB or smaller."
                      : "",
                  );
                }}
              />
            </label>
            <p>
              Only one active request per order line is allowed. Include all
              units you wish to return.
            </p>
            <Button disabled={busy}>
              {busy ? "Submitting…" : "Submit request"}
            </Button>
          </form>
        </details>
      )}
      <p role="status" className="mt-4">
        {message}
      </p>
    </section>
  );
}

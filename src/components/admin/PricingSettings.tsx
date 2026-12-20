import { redirect } from "next/navigation";
import { pricingSettings } from "@/server/queries/settings";
import { PricingForm } from "@/components/admin/PricingForm";
import type { Database } from "@/types/database";
type Coupon = Database["public"]["Tables"]["coupons"]["Row"];
function rupees(n?: number | null) {
  return n == null ? "" : (n / 100).toFixed(2);
}
function Amount({
  name,
  label,
  value,
  optional = false,
}: {
  name: string;
  label: string;
  value?: number | null;
  optional?: boolean;
}) {
  return (
    <label>
      {label} (₹)
      <input
        name={name}
        required={!optional}
        type="number"
        min="0"
        step="0.01"
        defaultValue={rupees(value)}
      />
    </label>
  );
}
function Offer({ c }: { c?: Coupon }) {
  return (
    <details className="border-t py-4">
      <summary className="cursor-pointer text-lg">
        {c ? c.code + (c.active ? "" : " · inactive") : "Create coupon"}
      </summary>
      <PricingForm create={!c}>
        <input type="hidden" name="kind" value="coupon" />
        {c && <input type="hidden" name="id" value={c.id} />}
        <label>
          Code
          <input
            name="code"
            required
            defaultValue={c?.code}
            minLength={3}
            maxLength={40}
          />
        </label>
        <label>
          Percentage (1–70)
          <input
            type="number"
            name="percent_off"
            min="1"
            max="70"
            defaultValue={c?.percent_off ?? ""}
          />
        </label>
        <Amount
          optional
          name="amount_off"
          label="Fixed discount"
          value={c?.amount_off}
        />
        <Amount name="minimum" label="Minimum spend" value={c?.minimum ?? 0} />
        <Amount
          name="max_discount"
          label="Percentage cap"
          value={c?.max_discount ?? 50000}
        />
        <label>
          Expiry (UTC)
          <input
            type="datetime-local"
            name="ends_at"
            step="any"
            defaultValue={
              c?.ends_at ? new Date(c.ends_at).toISOString().slice(0, -1) : ""
            }
          />
        </label>
        <label>
          Total uses (blank for unlimited)
          <input
            name="usage_limit"
            type="number"
            min="1"
            defaultValue={c?.usage_limit ?? ""}
          />
        </label>
        <label>
          Uses per customer
          <input
            required
            name="per_customer_limit"
            type="number"
            min="1"
            defaultValue={c?.per_customer_limit ?? 1}
          />
        </label>
        <label>
          Active
          <input
            className="size-6!"
            name="active"
            type="checkbox"
            defaultChecked={c?.active ?? true}
          />
        </label>
      </PricingForm>
    </details>
  );
}
export async function PricingSettings({
  section,
}: {
  section: "shipping" | "coupons";
}) {
  const data = await pricingSettings(section);
  if (!data) redirect("/login");
  return (
    <section className="max-w-5xl text-sm">
      <h1 className="mb-8 font-display text-5xl">
        {section === "shipping" ? "Shipping" : "Coupons"}
      </h1>
      {section === "shipping" ? (
        <>
          <h2 className="mb-6 font-display text-4xl">Delivery</h2>
          {data.rates.map((r) => (
            <section key={r.id} className="border-t pt-4">
              <h3 className="text-lg">{r.name}</h3>
              <PricingForm>
                <input type="hidden" name="kind" value="rate" />
                <input type="hidden" name="code" value={r.code} />
                <Amount label="Flat rate" name="price" value={r.price} />
                {r.code === "standard" && (
                  <Amount
                    name="free_from"
                    label="Free after discount from"
                    value={r.free_from}
                  />
                )}
              </PricingForm>
            </section>
          ))}
        </>
      ) : (
        <>
          <p className="my-4">
            Enter either a percentage or a fixed discount. The cap applies to
            percentages only.
          </p>
          {data.coupons.map((c) => (
            <Offer key={c.id} c={c} />
          ))}
          <Offer />
        </>
      )}
    </section>
  );
}

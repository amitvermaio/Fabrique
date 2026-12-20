import Link from "next/link";
import { preferences } from "@/server/queries/management";
import { ManageForm } from "@/components/admin/ManageForm";
export default async function Settings() {
  const p = await preferences();
  return (
    <>
      <h1 className="font-display text-5xl">Store settings</h1>
      <ManageForm
        className="grid! max-w-3xl gap-6! rounded-lg border p-6 sm:grid-cols-2 [&_input]:w-full"
        fields={{ op: "settings" }}
        label="Save settings"
      >
        <label>
          Store name
          <input required name="name" maxLength={100} defaultValue={p.name} />
        </label>
        <label>
          Public contact
          <input
            name="contact"
            maxLength={240}
            defaultValue={p.contact ?? ""}
          />
        </label>
        <label>
          Customer support email
          <input
            name="support_email"
            type="email"
            defaultValue={p.support_email ?? ""}
          />
        </label>
        <label>
          Reply-to for order emails
          <input
            name="reply_email"
            type="email"
            defaultValue={p.reply_email ?? ""}
          />
        </label>
        <label>
          Checkout currency
          <input name="currency" readOnly value={p.currency} />
        </label>
        <label>
          Included tax (%)
          <input
            required
            name="tax_bps"
            type="number"
            step="0.01"
            min="0"
            max="100"
            defaultValue={(p.tax_bps / 100).toFixed(2)}
          />
        </label>
        <p className="text-muted-foreground sm:col-span-2">
          The rate breaks down tax included in merchandise after discounts.
          Shipping is excluded. Prices and past invoices stay unchanged.
        </p>
      </ManageForm>
      <nav className="flex gap-6 underline">
        <Link prefetch={false} href="/admin/coupons">
          Manage coupons
        </Link>
        <Link prefetch={false} href="/admin/shipping">
          Shipping rates
        </Link>
      </nav>
    </>
  );
}

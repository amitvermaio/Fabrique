import { addresses } from "@/server/queries/account";
import { AccountForm } from "@/components/account/AccountForm";
const fields = [
  ["recipient", "Recipient", "name"],
  ["line1", "Street address", "address-line1"],
  ["line2", "Apartment or landmark (optional)", "address-line2"],
  ["city", "City", "address-level2"],
  ["region", "State or union territory", "address-level1"],
  ["postal_code", "PIN code", "postal-code"],
  ["phone", "Mobile number", "tel"],
] as const;
function Editor({
  row,
}: {
  row?: Awaited<ReturnType<typeof addresses>>[number];
}) {
  return (
    <details className="py-3">
      <summary className="cursor-pointer text-sm underline underline-offset-4">
        {row ? "Edit address" : "Add a new address"}
      </summary>
      <AccountForm action="address" id={row?.id} label="Save address">
        {fields.map(([name, label, auto]) => (
          <label key={name}>
            {label}
            <input
              name={name}
              required={name !== "line2"}
              autoComplete={auto}
              defaultValue={row?.[name] ?? ""}
              maxLength={name === "postal_code" ? 6 : 120}
            />
          </label>
        ))}
        <label>
          Country
          <input name="country" value="IN" readOnly />
        </label>
      </AccountForm>
    </details>
  );
}
export default async function Page() {
  const rows = await addresses();
  return (
    <>
      <h2>Addresses</h2>
      <Editor />
      {!rows.length && (
        <p className="mt-6">
          No saved addresses yet. Add one to use at checkout.
        </p>
      )}
      <div className="mt-5 grid items-start gap-5 md:grid-cols-2">
        {rows.map((r) => (
          <article key={r.id} className="border p-5 text-sm leading-6">
            <h3 className="mb-2 font-medium">
              {r.recipient}
              {r.is_default && (
                <span className="ml-3 bg-muted px-2 py-1 text-xs">Default</span>
              )}
            </h3>
            <p>
              {[r.line1, r.line2, r.city, r.region, r.postal_code, r.country]
                .filter(Boolean)
                .join(", ")}
            </p>
            <p>{r.phone}</p>
            <Editor row={r} />
            <div className="flex flex-wrap gap-5 border-t">
              {!r.is_default && (
                <AccountForm
                  action="default"
                  id={r.id}
                  label="Make default"
                  small
                />
              )}
              <AccountForm action="delete" id={r.id} label="Delete" small />
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

"use client";
import { useFormContext } from "react-hook-form";
import Link from "next/link";
import type { Profile } from "@/server/queries/checkout";
import type { ShippingForm } from "@/schemas/checkout";
export function defaults(profile: Profile, id?: string): ShippingForm {
  const row = profile.addresses.find((a) => a.id === id);
  return {
    email: profile.email,
    recipient: row?.recipient ?? "",
    line1: row?.line1 ?? "",
    line2: row?.line2 ?? "",
    city: row?.city ?? "",
    region: row?.region ?? "",
    country: "IN",
    postal_code: row?.postal_code ?? "",
    phone: row?.phone ?? "",
    save: false,
  };
}
const fields = [
  ["email", "Email", "email"],
  ["recipient", "Full name", "name"],
  ["phone", "Mobile number", "tel"],
  ["line1", "Street address", "address-line1"],
  ["line2", "Apartment or landmark (optional)", "address-line2"],
  ["city", "City", "address-level2"],
  ["region", "State or union territory", "address-level1"],
  ["postal_code", "PIN code", "postal-code"],
] as const;
export function ShippingFields({ profile }: { profile: Profile }) {
  const {
    register,
    reset,
    formState: { errors },
  } = useFormContext<ShippingForm>();
  return (
    <fieldset className="min-w-0 space-y-5 text-sm">
      <legend className="mb-5 font-display text-4xl">Delivery address</legend>
      {!profile.viewer && (
        <p>
          Checking out as a guest.{" "}
          <Link prefetch={false} className="underline" href="/login">
            Sign in for saved addresses
          </Link>
        </p>
      )}
      {!!profile.addresses.length && (
        <label className="block">
          Saved address
          <select
            className="mt-2 block h-12 w-full border bg-background px-3"
            defaultValue={profile.addresses[0].id}
            onChange={(e) => reset(defaults(profile, e.target.value))}
          >
            {profile.addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.recipient} · {a.line1}, {a.city}
              </option>
            ))}
            <option value="">New address</option>
          </select>
        </label>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map(([name, label, auto]) => (
          <label
            key={name}
            className={
              name === "email" || name.startsWith("line") ? "sm:col-span-2" : ""
            }
          >
            {label}
            <input
              {...register(name)}
              autoComplete={auto}
              type={
                name === "email" ? "email" : name === "phone" ? "tel" : "text"
              }
              readOnly={name === "email" && !!profile.email}
              inputMode={name === "postal_code" ? "numeric" : undefined}
              className="mt-2 block h-12 w-full border px-3 read-only:bg-muted"
              aria-invalid={!!errors[name]}
              aria-describedby={errors[name] ? name + "-error" : undefined}
            />
            {errors[name] && (
              <span
                role="alert"
                id={name + "-error"}
                className="mt-1 block text-sm"
              >
                {errors[name]?.message}
              </span>
            )}
          </label>
        ))}
        <label>
          Country
          <input
            {...register("country")}
            readOnly
            className="mt-2 block h-12 w-full border bg-muted px-3"
          />
        </label>
      </div>
      {profile.viewer && (
        <label className="flex items-center gap-3">
          <input
            className="size-4 accent-foreground"
            type="checkbox"
            {...register("save")}
          />
          Save as a new address
        </label>
      )}
    </fieldset>
  );
}

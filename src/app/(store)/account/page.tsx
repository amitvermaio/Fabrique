import Link from "next/link";
import { profile } from "@/server/queries/account";
import { AccountForm } from "@/components/account/AccountForm";
export default async function Account({ searchParams }: PageProps<"/account">) {
  const p = await profile();
  return (
    <>
      <h2>Profile</h2>
      {(await searchParams).error === "signout" && (
        <p role="alert">Unable to sign out. Try again.</p>
      )}
      <p className="mb-2 text-sm">Signed in as {p.email}</p>
      <AccountForm action="profile" label="Save profile">
        <label>
          Full name
          <input
            name="full_name"
            autoComplete="name"
            required
            minLength={2}
            maxLength={120}
            defaultValue={p.full_name ?? ""}
          />
        </label>
      </AccountForm>
      <details className="mt-7 border-y py-5">
        <summary className="cursor-pointer font-display text-3xl">
          Change password
        </summary>
        <AccountForm action="password" label="Update password">
          <label>
            Current password
            <input
              type="password"
              name="current"
              required
              autoComplete="current-password"
            />
          </label>
          <label>
            New password
            <input
              type="password"
              name="password"
              minLength={8}
              required
              autoComplete="new-password"
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              name="confirm"
              minLength={8}
              required
              autoComplete="new-password"
            />
          </label>
          <Link className="underline" href="/forgot-password">
            Forgot your password or signed in without one?
          </Link>
        </AccountForm>
      </details>
    </>
  );
}

import { signOut } from "@/server/actions/auth";
import { customer } from "@/server/queries/account";
import { AccountNav } from "@/components/account/AccountNav";
export const metadata = {
  title: "My account — Fabrique",
  robots: { index: false, follow: false },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await customer();
  return (
    <div className="mx-auto w-full max-w-7xl px-gutter py-section">
      <div className="mb-8 flex items-center justify-between gap-3">
        <h1 className="editorial">My account</h1>
        <form action={signOut}>
          <button className="py-3 text-sm underline underline-offset-4">
            Sign out
          </button>
        </form>
      </div>
      <div className="grid gap-8 border-t pt-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <AccountNav />
        <section className="min-w-0 break-words [&_h2]:mb-6 [&_h2]:font-display [&_h2]:text-3xl sm:[&_h2]:text-4xl">
          {children}
        </section>
      </div>
    </div>
  );
}

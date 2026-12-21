import { z } from "zod";
import { SupportForm } from "@/components/store/SupportForm";
export const metadata = {
  title: "Newsletter preferences",
  robots: { index: false },
  referrer: "no-referrer",
};
export default async function Page({
  searchParams,
}: PageProps<"/unsubscribe">) {
  const token = z.uuid().safeParse((await searchParams).token);
  return (
    <section className="mx-auto max-w-xl px-gutter py-section">
      <h1 className="editorial mb-5">Newsletter preferences</h1>
      {token.success ? (
        <>
          <p>
            This stops newsletter messages. Your order and account emails stay
            unchanged.
          </p>
          <SupportForm token={token.data} />
        </>
      ) : (
        <p>Use the unsubscribe link from your welcome email.</p>
      )}
    </section>
  );
}

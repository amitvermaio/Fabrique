import { z } from "zod";
import { notFound } from "next/navigation";
import { checkoutProfile } from "@/server/queries/checkout";
import { Checkout } from "@/components/store/Checkout";
export const metadata = {
  title: "Checkout — Fabrique",
  description:
    "Review delivery details, shipping costs and your order before continuing to secure payment.",
  robots: { index: false, follow: false },
};
export default async function Page({ searchParams }: PageProps<"/checkout">) {
  const variant = z
    .uuid()
    .optional()
    .safeParse((await searchParams).variant);
  if (!variant.success) notFound();
  const profile = await checkoutProfile();
  return (
    <Checkout
      key={(profile.viewer ?? "guest") + (variant.data ?? "cart")}
      profile={profile}
      variant={variant.data}
    />
  );
}

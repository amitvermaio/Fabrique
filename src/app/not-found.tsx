import Link from "next/link";
export default function Missing() {
  return (
    <main className="grid min-h-dvh place-content-center gap-6 px-gutter text-center">
      <p className="eyebrow text-accent">Fabrique · 404</p>
      <h1 className="editorial">This page is out of reach</h1>
      <p>Check the address or browse our latest collection.</p>
      <Link href="/shop" className="underline underline-offset-4">
        Return to the shop
      </Link>
    </main>
  );
}

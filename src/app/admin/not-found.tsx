import Link from "next/link";
export default function Missing() {
  return (
    <>
      <h1 className="font-display text-4xl">Order unavailable</h1>
      <Link prefetch={false} href="/admin/orders" className="underline">
        View orders
      </Link>
    </>
  );
}

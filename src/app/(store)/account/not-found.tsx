import Link from "next/link";
export default function Missing() {
  return (
    <>
      <h2>Order unavailable</h2>
      <Link className="underline" href="/account/orders">
        Back to orders
      </Link>
    </>
  );
}

import Link from "next/link";
export default function Missing() {
  return (
    <section className="py-section text-center">
      <h1 className="editorial">This piece or edit is unavailable</h1>
      <Link className="mt-6 inline-block underline" href="/shop">
        Browse all pieces
      </Link>
    </section>
  );
}

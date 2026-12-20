import Link from "next/link";
export default function Missing() {
  return (
    <section className="py-section text-center">
      <h1 className="editorial">Order unavailable</h1>
      <p className="my-6">
        Sign in with the account used at checkout or open this page in the
        original guest browser.
      </p>
      <Link className="underline" href="/login">
        Sign in
      </Link>
    </section>
  );
}

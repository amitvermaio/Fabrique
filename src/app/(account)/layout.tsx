import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";

export default function AccountLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-dvh md:grid-cols-2">
      <div className="relative hidden md:block">
        <Image
          src="/coast.png"
          alt=""
          fill
          preload
          sizes="50vw"
          className="object-cover object-[76%_center]"
        />
      </div>
      <div className="flex flex-col px-gutter py-8">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-3 font-display text-3xl"
        >
          <ArrowLeft size={18} />
          Fabrique
        </Link>
        <section className="mx-auto my-auto w-full max-w-sm py-10">
          <Suspense fallback={<p role="status">Loading account…</p>}>
            {children}
          </Suspense>
        </section>
      </div>
    </main>
  );
}

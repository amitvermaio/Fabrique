import { storeInfo } from "@/server/queries/storeInfo";
import { Suspense } from "react";
import { getHome } from "@/server/queries/home";
import { ShopPanel } from "@/components/store/ShopPanel";
async function Panels() {
  const { collections } = await getHome();
  return (
    <ShopPanel
      groups={Object.fromEntries(collections.map((c) => [c.slug, c.name]))}
    />
  );
}
import { Header } from "@/components/store/Header";
import { Footer } from "@/components/store/Footer";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 focus:absolute focus:bg-background focus:not-sr-only focus:p-4"
      >
        Skip to content
      </a>
      <Suspense
        fallback={
          <div className="h-16 bg-background lg:h-20" aria-hidden="true" />
        }
      >
        <Header name={(await storeInfo()).name} />
      </Suspense>

      <main id="main" tabIndex={-1} className="flex flex-1 flex-col">
        {children}
      </main>
      <Suspense fallback={null}>
        <Panels />
      </Suspense>
      <Footer />
    </div>
  );
}

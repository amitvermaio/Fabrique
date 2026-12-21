import { CookiePreferences } from "@/components/store/CookiePreferences";
import { storeInfo } from "@/server/queries/storeInfo";
import { Suspense } from "react";
import { getHome } from "@/server/queries/home";
import { ShopPanel } from "@/components/store/ShopPanel";
async function Panels() {
  const { products, collections } = await getHome();
  return (
    <ShopPanel
      products={products}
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
      <a href="#main" className="sr-only focus:not-sr-only focus:p-4">
        Skip to content
      </a>
      <Header name={(await storeInfo()).name} />
      <CookiePreferences />
      <main id="main" className="flex flex-1 flex-col">
        {children}
      </main>
      <Suspense fallback={null}>
        <Panels />
      </Suspense>
      <Footer />
    </div>
  );
}

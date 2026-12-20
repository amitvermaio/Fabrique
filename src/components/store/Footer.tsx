import { storeInfo } from "@/server/queries/storeInfo";
import { ArrowUp } from "lucide-react";
export async function Footer() {
  const info = await storeInfo();
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t px-gutter py-7 text-sm">
      <span className="font-display text-3xl tracking-tight">{info.name}</span>
      <span className="order-last w-full text-muted-foreground sm:order-none sm:w-auto">
        © 2026 {info.name} {info.contact}{" "}
        {info.support_email && (
          <a className="underline" href={"mailto:" + info.support_email}>
            {info.support_email}
          </a>
        )}
      </span>
      <a
        href="#top"
        className="inline-flex min-h-11 items-center gap-3 hover:underline"
      >
        Back to top <ArrowUp size={16} />
      </a>
    </footer>
  );
}

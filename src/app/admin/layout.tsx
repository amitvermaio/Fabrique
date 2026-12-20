import { Suspense } from "react";
import { requireOwner } from "@/server/queries/owner";
import { AdminShell } from "@/components/admin/AdminShell";
import Loading from "./loading";
export const metadata = {
  title: "Fabrique · Owner studio",
  robots: { index: false, follow: false },
};
async function Guard({ children }: { children: React.ReactNode }) {
  await requireOwner();
  return <AdminShell>{children}</AdminShell>;
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <Guard>{children}</Guard>
    </Suspense>
  );
}

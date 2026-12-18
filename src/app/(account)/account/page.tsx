import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { signOut } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Account — Fabrique" };
export default async function Account({ searchParams }: PageProps<"/account">) {
  const client = await serverClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/login");
  return (
    <>
      <h1 className="font-display text-5xl">Your account</h1>
      <p className="my-6 break-all text-muted-foreground">{user.email}</p>
      {(await searchParams).error === "signout" && (
        <p role="alert">Unable to sign out. Please try again.</p>
      )}
      <form action={signOut}>
        <Button>Sign out</Button>
      </form>
    </>
  );
}

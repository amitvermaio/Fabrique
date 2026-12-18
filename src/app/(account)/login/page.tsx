import { AuthForm } from "@/components/shared/AuthForm";
export const metadata = { title: "Sign in — Fabrique" };
export default function Page() {
  return <AuthForm initial="login" />;
}

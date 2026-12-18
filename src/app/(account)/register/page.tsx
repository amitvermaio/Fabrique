import { AuthForm } from "@/components/shared/AuthForm";
export const metadata = { title: "Create account — Fabrique" };
export default function Page() {
  return <AuthForm initial="register" />;
}

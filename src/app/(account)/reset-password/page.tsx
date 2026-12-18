import { AuthForm } from "@/components/shared/AuthForm";
export const metadata = { title: "Reset password — Fabrique" };
export default function Page() {
  return <AuthForm initial="reset" />;
}

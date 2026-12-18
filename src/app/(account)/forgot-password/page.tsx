import { AuthForm } from "@/components/shared/AuthForm";
export const metadata = { title: "Forgot password — Fabrique" };
export default function Page() {
  return <AuthForm initial="forgot" />;
}

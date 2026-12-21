"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authSchema, type AuthMode } from "@/schemas/auth";
import { authenticate } from "@/server/actions/auth";

const labels = {
  login: ["Welcome back", "Sign in"],
  register: ["Create an account", "Create account"],
  magic: ["Email sign-in", "Send magic link"],
  forgot: ["Forgot password?", "Send reset link"],
  reset: ["Choose a password", "Update password"],
};
export function AuthForm({ initial }: { initial: AuthMode }) {
  const prefix = initial + useId();
  const params = useSearchParams();
  const [mode, setMode] = useState(initial);
  const [notice, setNotice] = useState(
    params.get("error") === "callback"
      ? "This link is invalid or expired. Please request another."
      : "",
  );
  const [pending, setPending] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<{ email: string; password: string }>({ shouldUnregister: true });
  const [heading, submit] = labels[mode];
  const login = mode === "login" || mode === "magic";

  async function send(input: unknown) {
    setNotice("");
    const parsed = authSchema.safeParse(input);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "email" || field === "password")
          setError(field, { message: issue.message });
      }
      return;
    }
    setPending(true);
    try {
      const result = await authenticate(parsed.data);
      if (!result.ok) {
        setNotice(result.error);
        toast.error(result.error);
        return;
      }
      if (result.data.destination) {
        if (mode === "reset") toast.success("Password updated.");
        window.location.assign(result.data.destination);
      } else if (result.data.message) {
        setNotice(result.data.message);
        toast.success(result.data.message);
      }
    } catch {
      setNotice("Unable to connect. Please try again.");
    } finally {
      setPending(false);
    }
  }
  const fieldStyle =
    "mt-2 h-12 w-full rounded-md border bg-background px-3 text-base";
  return (
    <>
      <h1 className="mb-8 font-display text-5xl tracking-tight">{heading}</h1>
      <form
        noValidate
        className="space-y-5 text-sm"
        onSubmit={handleSubmit((values) => send({ ...values, mode }))}
      >
        {mode !== "reset" && (
          <div>
            <label htmlFor={prefix + "-email"}>Email address</label>
            <input
              {...register("email")}
              id={prefix + "-email"}
              type="email"
              required
              autoComplete="email"
              aria-invalid={!!errors.email}
              aria-describedby={prefix + "-email-error"}
              className={fieldStyle}
            />
            <p id={prefix + "-email-error"} role="alert">
              {errors.email?.message}
            </p>
          </div>
        )}
        {(mode === "login" || mode === "register" || mode === "reset") && (
          <div>
            <div className="flex justify-between">
              <label htmlFor={prefix + "-password"}>
                {mode === "reset" ? "New password" : "Password"}
              </label>
              {mode === "login" && (
                <Link href="/forgot-password" className="underline">
                  Forgot password?
                </Link>
              )}
            </div>
            <input
              {...register("password")}
              required
              id={prefix + "-password"}
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              aria-invalid={!!errors.password}
              aria-describedby={prefix + "-password-error"}
              className={fieldStyle}
            />
            <p id={prefix + "-password-error"} role="alert">
              {errors.password?.message}
            </p>
          </div>
        )}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Please wait…" : submit}
        </Button>
      </form>
      {notice && (
        <p className="mt-4 text-sm" role="status">
          {notice}
        </p>
      )}
      {login && (
        <Button
          className="mt-2 w-full"
          variant="link"
          disabled={pending}
          onClick={() => {
            clearErrors();
            setNotice("");
            setMode(mode === "magic" ? "login" : "magic");
          }}
        >
          {mode === "login" ? "Use a magic link" : "Use a password"}
        </Button>
      )}
      {(login || mode === "register") && (
        <Button
          variant="ghost"
          disabled={pending}
          className="mt-3 w-full border"
          onClick={() => send({ mode: "google" })}
        >
          Continue with Google
        </Button>
      )}
      {mode !== "reset" && (
        <p className="mt-8 text-center text-sm text-muted-foreground">
          {login ? "New to Fabrique? " : ""}
          <Link
            href={login ? "/register" : "/login"}
            className="underline underline-offset-4"
          >
            {login ? "Create an account" : "Back to sign in"}
          </Link>
        </p>
      )}
    </>
  );
}

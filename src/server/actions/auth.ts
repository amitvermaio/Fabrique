"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { redirect } from "next/navigation";
import { authSchema } from "@/schemas/auth";
import { serverClient } from "@/lib/supabase/server";
import { publicConfig } from "@/lib/supabase/config";

type AuthResult =
  | { ok: true; data: { message?: string; destination?: string } }
  | { ok: false; error: string };
const failure = (error: string): AuthResult => ({ ok: false, error });
const sent: AuthResult = {
  ok: true,
  data: {
    message:
      "If eligible, you’ll receive a link by email. Open it in this browser.",
  },
};
const signedIn: AuthResult = { ok: true, data: { destination: "/account" } };

export async function authenticate(raw: unknown): Promise<AuthResult> {
  const parsed = authSchema.safeParse(raw);
  if (!parsed.success) return failure("Check the details and try again.");
  const input = parsed.data;
  if (!(await permit("auth"))) return failure(slowDown);
  try {
    const client = await serverClient();
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (!site) return failure("Sign-in is not configured yet.");
    const callback = new URL("/auth/callback", site).href;
    switch (input.mode) {
      case "login": {
        const { error } = await client.auth.signInWithPassword({
          email: input.email,
          password: input.password,
        });
        return error
          ? failure(
              "Check your email and password and confirm your email address.",
            )
          : signedIn;
      }
      case "register": {
        const { data, error } = await client.auth.signUp({
          email: input.email,
          password: input.password,
          options: { emailRedirectTo: callback },
        });
        if (error)
          return failure(
            "Registration failed. Check your details or try again later.",
          );
        return data.session ? signedIn : sent;
      }
      case "magic": {
        const { error } = await client.auth.signInWithOtp({
          email: input.email,
          options: { shouldCreateUser: false, emailRedirectTo: callback },
        });
        return error && error.status === 429
          ? failure("Please wait before requesting another link.")
          : error && (!error.status || error.status >= 500)
            ? failure("Unable to send a link. Please try again.")
            : sent;
      }
      case "forgot": {
        const { error } = await client.auth.resetPasswordForEmail(input.email, {
          redirectTo: callback + "?flow=reset",
        });
        return error
          ? failure("Unable to send a link. Please wait and try again.")
          : sent;
      }
      case "reset": {
        const {
          data: { user },
        } = await client.auth.getUser();
        if (!user) return failure("Request another password reset link.");
        const { error } = await client.auth.updateUser({
          password: input.password,
        });
        return error
          ? failure(
              "Choose a different password or request another reset link.",
            )
          : signedIn;
      }
      case "google": {
        const { url, key } = publicConfig();
        const settings = await fetch(new URL("/auth/v1/settings", url), {
          headers: { apikey: key },
          cache: "no-store",
        });
        if (!settings.ok || !(await settings.json()).external?.google)
          return failure(
            "Google sign-in is unavailable. Use email to continue.",
          );
        const { data, error } = await client.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo: callback, skipBrowserRedirect: true },
        });
        return error
          ? failure("Google sign-in is unavailable.")
          : { ok: true, data: { destination: data.url } };
      }
    }
  } catch {
    return failure("We couldn’t connect to sign-in. Please try again later.");
  }
}

export async function signOut() {
  const client = await serverClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) redirect("/account?error=signout");
  redirect("/login");
}

"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { serviceClient } from "@/lib/supabase/admin";
import { newsletterEmail } from "@/schemas/newsletter";

export async function subscribe(input: unknown) {
  const parsed = newsletterEmail.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: "Enter a valid email address." } as const;
  try {
    if (!(await permit("newsletter")))
      return { ok: false, error: slowDown } as const;
    const { error } = await serviceClient()
      .from("newsletter_subscribers")
      .insert({ email: parsed.data });
    if (!error || error.code === "23505")
      return {
        ok: true,
        data: "Thank you for joining the Fabrique mailing list.",
      } as const;
  } catch {
    /* Return a retryable message without exposing service errors. */
  }
  return {
    ok: false,
    error: "We couldn’t save your email. Please try again.",
  } as const;
}

"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { z } from "zod";
import { serviceClient } from "@/lib/supabase/admin";
import { contact } from "@/schemas/contact";
type Result = { ok: true; data: string } | { ok: false; error: string };
export async function sendMessage(form: FormData): Promise<Result> {
  const parsed = contact.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const { name, email, body } = parsed.data;
  try {
    if (!(await permit("contact")))
      return { ok: false, error: slowDown } as const;
    const db = serviceClient();
    const recent = await db
      .from("contact_messages")
      .select("id", { head: true, count: "exact" })
      .eq("email", email)
      .gte("created_at", new Date(Date.now() - 3600000).toISOString());
    if (recent.error) throw recent.error;
    if ((recent.count ?? 0) >= 3)
      return {
        ok: false,
        error: "Please wait an hour before sending another message.",
      };
    const { error } = await db
      .from("contact_messages")
      .insert({ name, email, body });
    if (!error)
      return { ok: true, data: "Your message is in our support inbox." };
  } catch {}
  return { ok: false, error: "Unable to save your message. Please try again." };
}
export async function unsubscribe(value: string): Promise<Result> {
  const token = z.uuid().safeParse(value);
  if (!token.success) return { ok: false, error: "Invalid unsubscribe link." };
  try {
    const { error } = await serviceClient()
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq("id", token.data);
    if (!error)
      return { ok: true, data: "You’ve unsubscribed from the newsletter." };
  } catch {}
  return {
    ok: false,
    error: "Could not update your subscription. Please retry.",
  };
}

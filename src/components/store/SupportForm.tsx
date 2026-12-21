"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { sendMessage, unsubscribe } from "@/server/actions/contact";
export function SupportForm({ token }: { token?: string }) {
  const [busy, setBusy] = useState(false),
    [message, set] = useState("");
  return (
    <form
      className="mt-6 grid gap-4 text-sm [&_input]:mt-1 [&_input]:w-full [&_input]:rounded [&_input]:border [&_input]:p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        try {
          const r =
            token === undefined
              ? await sendMessage(new FormData(form))
              : await unsubscribe(token);
          if (r.ok) {
            set(r.data);
            toast.success(r.data);
            form.reset();
          } else {
            set(r.error);
            toast.error(r.error);
          }
        } catch {
          set("Check your connection and retry.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {token === undefined && (
        <>
          <label>
            Name
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label>
            Email
            <input
              name="email"
              autoComplete="email"
              required
              type="email"
              maxLength={254}
            />
          </label>
          <input name="website" type="hidden" value="" />
          <label>
            How can we help?
            <textarea
              name="body"
              required
              minLength={10}
              maxLength={3000}
              rows={6}
              className="mt-1 w-full rounded border p-3"
            />
          </label>
        </>
      )}
      <Button disabled={busy}>
        {busy
          ? "Saving…"
          : token === undefined
            ? "Send message"
            : "Confirm unsubscribe"}
      </Button>
      <p role="status">{message}</p>
    </form>
  );
}

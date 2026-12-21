"use client";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";

import { subscribe } from "@/server/actions/newsletter";

export function Newsletter({ code }: { code?: string }) {
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <section className="grid gap-8 bg-muted px-gutter py-section md:grid-cols-2 md:items-center">
      <div>
        <h2 className="editorial">Letters from Fabrique</h2>
        <p className="mt-3 text-muted-foreground">
          New collections, styling notes and early access by email.{" "}
          {code && (
            <>
              Join for welcome code <strong>{code}</strong>. Offer limits apply.
            </>
          )}{" "}
          Unsubscribe anytime.
        </p>
      </div>
      <form
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const schema = await import("@/schemas/newsletter").catch(() => null);
          if (!schema) {
            setMessage("Could not load the form. Please reload and try again.");
            return;
          }
          const { newsletterEmail } = schema;
          const parsed = newsletterEmail.safeParse(
            new FormData(form).get("email"),
          );
          setInvalid(!parsed.success);
          if (!parsed.success) {
            setMessage("Enter a valid email address.");
            return;
          }
          setPending(true);
          try {
            const result = await subscribe(parsed.data);
            if (result.ok) {
              setMessage(result.data);
              toast.success(result.data);
              form.reset();
            } else {
              setMessage(result.error);
              toast.error(result.error);
            }
          } catch {
            setMessage("Please check your connection and try again.");
          } finally {
            setPending(false);
          }
        }}
      >
        <div className="flex border-b border-foreground">
          <input
            className="h-14 min-w-0 flex-1 bg-transparent placeholder:text-muted-foreground"
            placeholder="Your email address"
            type="email"
            name="email"
            autoComplete="email"
            aria-label="Newsletter email"
            aria-invalid={invalid}
            aria-describedby="newsletter-message"
            required
          />
          <button
            disabled={pending}
            className="flex items-center gap-3 text-sm font-medium"
          >
            {pending ? "Joining…" : "Subscribe"} <ArrowRight size={18} />
          </button>
        </div>
        <p role="status" id="newsletter-message" className="mt-2 text-sm">
          {message}
        </p>
      </form>
    </section>
  );
}

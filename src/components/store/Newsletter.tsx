"use client";
import { useState } from "react";
import { toast } from "sonner";

import { subscribe } from "@/server/actions/newsletter";

export function Newsletter() {
  const [message, setMessage] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [pending, setPending] = useState(false);
  return (
    <section className="max-w-md">
      <div>
        <h2 className="font-display text-[clamp(2rem,2.8vw,2.75rem)] leading-tight tracking-tight text-[#f6f4ef]">
          Letters from Fabrique
        </h2>
        <p className="mt-3 max-w-sm leading-6">
          Get styling notes and a first look at new collections by email.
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
        <div className="mt-5 flex gap-3 border-b border-white/60 text-white focus-within:border-white">
          <input
            className="h-12 min-w-0 flex-1 bg-transparent text-base placeholder:text-[#c7c8c3]"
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
            className="text-sm font-medium disabled:opacity-70"
          >
            {pending ? "Joining…" : "Subscribe"}
          </button>
        </div>
        <p role="status" id="newsletter-message" className="mt-2 text-sm">
          {message}
        </p>
      </form>
    </section>
  );
}

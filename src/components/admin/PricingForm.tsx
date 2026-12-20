"use client";
import { useState } from "react";
import { toast } from "sonner";
import { saveSettings } from "@/server/actions/settings";
import { Button } from "@/components/ui/button";
export function PricingForm({
  children,
  create = false,
}: {
  children: React.ReactNode;
  create?: boolean;
}) {
  const [message, set] = useState("");
  const [busy, start] = useState(false);
  return (
    <form
      className="grid items-end gap-4 py-6 sm:grid-cols-2 lg:grid-cols-3 [&_input]:mt-2 [&_input]:block [&_input]:w-full [&_input]:border [&_input]:p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        start(true);
        try {
          const result = await saveSettings(new FormData(form));
          if (result.ok) {
            set(result.data);
            toast.success(result.data);
            if (create) form.reset();
          } else {
            set(result.error);
            toast.error(result.error);
          }
        } catch {
          set("Unable to save. Please retry.");
        } finally {
          start(false);
        }
      }}
    >
      {children}
      <Button disabled={busy}>
        {create ? "Create coupon" : "Save changes"}
      </Button>
      <p role="status">{message}</p>
    </form>
  );
}

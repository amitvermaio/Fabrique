"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { manage, commitCatalog } from "@/server/actions/management";
export function ManageForm({
  fields,
  label,
  children,
  warning,
  upload = false,
  className = "",
}: {
  fields: Record<string, string | boolean>;
  label: string;
  children?: React.ReactNode;
  warning?: string;
  upload?: boolean;
  className?: string;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <form
      className={
        "flex flex-wrap items-end gap-3 [&_input]:mt-1 [&_input]:block [&_input]:max-w-full [&_input]:rounded [&_input]:border [&_input]:p-2 " +
        className
      }
      onSubmit={async (e) => {
        e.preventDefault();
        if (warning && !confirm(warning)) return;
        const form = e.currentTarget;
        const data = new FormData(form);
        setBusy(true);
        setError("");
        try {
          const r = upload ? await commitCatalog(data) : await manage(data);
          if (r.ok) {
            toast.success(upload ? "Catalog imported" : r.data);
            if (upload) form.reset();
          } else {
            setError(r.error);
            toast.error(r.error);
          }
        } catch {
          setError("Unable to save. Refresh and try again.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {Object.entries(fields).map(([key, value]) => (
        <input key={key} type="hidden" name={key} value={String(value)} />
      ))}
      {children}
      <Button disabled={busy} variant="outline">
        {busy ? "Saving…" : label}
      </Button>
      {error && (
        <p role="alert" className="basis-full">
          {error}
        </p>
      )}
    </form>
  );
}

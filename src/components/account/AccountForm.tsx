"use client";
import { useState } from "react";
import { toast } from "sonner";
import { editAccount } from "@/server/actions/account";
import { Button } from "@/components/ui/button";
export function AccountForm({
  action,
  id,
  children,
  label,
  small = false,
}: {
  action: string;
  id?: string;
  children?: React.ReactNode;
  label: string;
  small?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className={
        small
          ? "inline-block"
          : "grid max-w-xl gap-5 py-4 text-sm [&_input:not([type=checkbox])]:mt-2 [&_input:not([type=checkbox])]:block [&_input:not([type=checkbox])]:w-full [&_input:not([type=checkbox])]:border [&_input:not([type=checkbox])]:p-3"
      }
      onSubmit={async (e) => {
        e.preventDefault();
        if (
          action === "delete" &&
          !window.confirm("Remove this address from your account?")
        )
          return;
        const form = e.currentTarget;
        setBusy(true);
        setError("");
        try {
          const result = await editAccount(new FormData(form));
          if (!result.ok) {
            setError(result.error);
            toast.error(result.error);
            return;
          }
          toast.success(result.data);
          if (action === "password" || (action === "address" && !id))
            form.reset();
          form.closest("details")?.removeAttribute("open");
        } catch {
          setError("Unable to save. Please retry.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <input type="hidden" name="action" value={action} />
      {id && <input type="hidden" name="id" value={id} />}
      {children}
      <Button
        variant={small ? "link" : "default"}
        size={small ? "link" : "default"}
        className="justify-self-start"
        disabled={busy}
      >
        {busy ? "Saving…" : label}
      </Button>
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
    </form>
  );
}

"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { changeOrders } from "@/server/actions/owner";
import { command, labels, transitions, type Command } from "@/schemas/admin";
import { Button } from "@/components/ui/button";
function useChange() {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function run(input: Command, done?: () => void) {
    setError("");
    const parsed = command.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    if (
      input.operation === "cancelled" &&
      !confirm(
        "Cancel " +
          input.ids.length +
          " order(s) and restore stock? Payments require separate Stripe refunds.",
      )
    )
      return;
    if (
      input.operation === "expire" &&
      !confirm(
        "Expire this open Stripe checkout and release its reservation after webhook confirmation?",
      )
    )
      return;
    if (
      input.operation === "shipped" &&
      !confirm(
        "Mark " +
          input.ids.length +
          " order(s) shipped and notify eligible customers?",
      )
    )
      return;
    start(async () => {
      try {
        const r = await changeOrders(parsed.data);
        if (r.ok) {
          toast.success(r.data);
          done?.();
          return;
        }
        setError(r.error);
        toast.error(r.error);
      } catch {
        setError(
          "Connection interrupted. Refresh to check the order before retrying.",
        );
      }
    });
  }
  return {
    pending,
    run,
    feedback: (
      <span role="status" className="block text-sm">
        {pending ? "Saving…" : error}
      </span>
    ),
  };
}
export function Operations({
  ids,
  statuses,
  done,
}: {
  ids: string[];
  statuses: string[];
  done?: () => void;
}) {
  const { pending, run, feedback } = useChange();
  const options = (transitions[statuses[0]] ?? []).filter(
    (op) =>
      statuses.every((s) => transitions[s]?.includes(op)) &&
      (ids.length === 1 || op !== "expire"),
  );
  return (
    <div className="flex flex-wrap items-center gap-3">
      {options.length ? (
        options.map((op) => (
          <Button
            key={op}
            variant={op === "cancelled" ? "outline" : "default"}
            disabled={pending}
            onClick={() => run({ ids, operation: op }, done)}
          >
            {labels[op]}
          </Button>
        ))
      ) : (
        <span className="text-muted-foreground">
          {ids.length > 1
            ? "No shared status change available."
            : "No further fulfillment steps."}
        </span>
      )}
      {feedback}
    </div>
  );
}
export function EditOrder({
  id,
  tracking,
  url,
}: {
  id: string;
  tracking?: string | null;
  url?: string | null;
}) {
  const { pending, run, feedback } = useChange();
  const isTracking = tracking !== undefined;
  return (
    <form
      className="grid gap-3 [&_input]:mt-1 [&_input]:w-full [&_input]:rounded [&_input]:border [&_input]:p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        run(
          isTracking
            ? {
                ids: [id],
                operation: "tracking",
                tracking: String(data.get("tracking")),
                url: String(data.get("url")),
              }
            : { ids: [id], operation: "note", note: String(data.get("note")) },
          () => {
            if (!isTracking) form.reset();
          },
        );
      }}
    >
      {isTracking ? (
        <>
          <label>
            Tracking number
            <input
              name="tracking"
              required
              maxLength={120}
              defaultValue={tracking ?? ""}
            />
          </label>
          <label>
            Carrier link (optional)
            <input
              name="url"
              type="url"
              pattern="https://.+"
              placeholder="https://"
              maxLength={2048}
              defaultValue={url ?? ""}
            />
          </label>
        </>
      ) : (
        <label>
          Private staff note
          <textarea
            name="note"
            required
            maxLength={2000}
            rows={3}
            className="mt-1 w-full rounded border p-3"
          />
        </label>
      )}
      <Button variant="outline" disabled={pending}>
        {isTracking ? labels.tracking : labels.note}
      </Button>
      {feedback}
    </form>
  );
}

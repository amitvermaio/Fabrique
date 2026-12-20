"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/catalog";
import { canRefund, type PaymentRow } from "@/lib/payments";
import { reasons, refundInput } from "@/schemas/payments";
import { refundPayment, resyncPayment } from "@/server/actions/payments";
export function Resync({ id }: { id: string }) {
  const [busy, start] = useTransition();
  return (
    <Button
      variant="link"
      size="link"
      disabled={busy}
      onClick={() =>
        start(async () => {
          try {
            const r = await resyncPayment(id);
            if (r.ok) toast.success(r.data);
            else toast.error(r.error);
          } catch {
            toast.error("Refresh the page and check the last sync time.");
          }
        })
      }
    >
      {busy ? "Checking Stripe…" : "Resync from Stripe"}
    </Button>
  );
}
export function RefundButton({
  payment: p,
  returnId,
  limit,
}: {
  returnId?: string;
  limit?: number;
  payment: PaymentRow;
}) {
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const [request, setRequest] = useState("");
  const [confirm, setConfirm] = useState(false);
  const balance = p.amount - p.refunded;
  const retry = p.request_state === "reserved";
  const max = Math.min(limit ?? balance, balance);
  const fixed = ((p.request_amount ?? max) / 100).toFixed(2);
  const [amount, setAmount] = useState(fixed);
  const [reason, setReason] = useState(p.reason ?? "requested_by_customer");
  const [restore, setRestore] = useState(!!p.restore);
  if (p.request_state === "submitted" || p.pending)
    return <span>Awaiting Stripe</span>;
  if (!retry && !canRefund(p)) return null;
  const parsed = refundInput.safeParse({
    payment: p.id,
    request,
    expected: balance,
    amount,
    reason,
    restore,
  });
  function toggle(value: boolean) {
    if (busy) return;
    if (value) {
      setAmount(fixed);
      setReason(p.reason ?? "requested_by_customer");
      setRestore(!!p.restore);
      setRequest(p.request_id ?? crypto.randomUUID());
      setError("");
      setConfirm(false);
    }
    setOpen(value);
  }
  return (
    <Dialog.Root open={open} onOpenChange={toggle}>
      <Dialog.Trigger asChild>
        <Button variant="outline">{retry ? "Retry refund" : "Refund"}</Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[90dvh] w-[92vw] max-w-md -translate-1/2 space-y-4 overflow-auto rounded-lg bg-background p-6 text-sm">
          <Dialog.Title className="font-display text-4xl">
            {confirm ? "Confirm refund" : "Refund payment"}
          </Dialog.Title>
          <Dialog.Description className="wrap-anywhere text-muted-foreground">
            Order #{p.order_id.slice(0, 8)} · {p.stripe_payment_intent}
            <br />
            Available {money(max, p.currency)} · Stripe test mode
          </Dialog.Description>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!parsed.success) {
                setError(parsed.error.issues[0].message);
                return;
              }
              if (!confirm) {
                setConfirm(true);
                setError("");
                return;
              }
              start(async () => {
                try {
                  const r = await refundPayment({
                    returnId,
                    payment: p.id,
                    request,
                    expected: balance,
                    amount,
                    reason: parsed.data.reason,
                    restore,
                  });
                  if (!r.ok) {
                    setError(r.error);
                    toast.error(r.error);
                    return;
                  }
                  setOpen(false);
                  toast.success(r.data);
                } catch {
                  setError("Refresh and check the request before retrying.");
                }
              });
            }}
          >
            {confirm && parsed.success ? (
              <div className="space-y-3 rounded bg-muted p-4">
                <strong className="text-xl">
                  {money(parsed.data.amount, p.currency)}
                </strong>
                <p>{reasons[parsed.data.reason]}</p>
                <p>
                  {restore
                    ? "Restore all order items if still debited."
                    : "Keep current stock levels."}
                </p>
                <p>
                  Funds return to the original payment method. This action
                  cannot be undone. The customer will be emailed after Stripe
                  confirms.
                </p>
              </div>
            ) : (
              <>
                <fieldset disabled={retry} className="grid gap-4">
                  <label>
                    Refund amount (₹)
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={(max / 100).toFixed(2)}
                      className="mt-1 w-full rounded border p-3"
                      value={amount}
                      onChange={(e) => {
                        setAmount(e.target.value);
                        setRestore(false);
                      }}
                    />
                  </label>
                  <label>
                    Reason
                    <select
                      className="mt-1 w-full rounded border bg-background p-3"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    >
                      {Object.entries(reasons).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={restore}
                      disabled={
                        !parsed.success || parsed.data.amount !== balance
                      }
                      onChange={(e) => setRestore(e.target.checked)}
                    />
                    Restore all items on a full refund
                  </label>
                </fieldset>
                {retry && (
                  <p>
                    This retries the original Stripe request with the same key.
                  </p>
                )}
              </>
            )}
            <span role="alert">{error}</span>
            <div className="flex flex-wrap justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="ghost" disabled={busy}>
                  Cancel
                </Button>
              </Dialog.Close>
              <Button disabled={busy}>
                {busy
                  ? "Submitting…"
                  : confirm
                    ? "Confirm refund"
                    : "Review refund"}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

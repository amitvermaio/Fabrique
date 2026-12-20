"use client";
import Link from "next/link";
import { useShopping } from "@/store/shopping";
import { AccountForm } from "@/components/account/AccountForm";
export function StockAlert({ id }: { id: string }) {
  const signedIn = useShopping((s) => !!s.viewer);
  return signedIn ? (
    <AccountForm
      small
      id={id}
      action="subscribe"
      label="Notify me when this size returns"
    />
  ) : (
    <Link href="/login" className="mt-3 inline-block text-sm underline">
      Sign in for a back-in-stock alert
    </Link>
  );
}

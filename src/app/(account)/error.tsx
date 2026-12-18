"use client";
import { Button } from "@/components/ui/button";
export default function AccountError({ reset }: { reset: () => void }) {
  return (
    <div role="alert">
      <p className="mb-4">We couldn’t load your account.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

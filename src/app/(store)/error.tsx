"use client";
import { Button } from "@/components/ui/button";
export default function StoreError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="m-auto p-section text-center">
      <p className="eyebrow">500 · Fabrique</p>
      <h1 className="mb-6 font-display text-4xl">
        We couldn’t load this page.
      </h1>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}

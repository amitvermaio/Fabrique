"use client";
import { Button } from "@/components/ui/button";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="space-y-5 p-8">
      <h1 className="font-display text-4xl">Couldn’t load this view</h1>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}

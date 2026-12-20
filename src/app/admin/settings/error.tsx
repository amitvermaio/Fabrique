"use client";
export default function ErrorView({ reset }: { reset: () => void }) {
  return (
    <div role="alert" className="p-gutter">
      Could not load pricing.{" "}
      <button className="underline" onClick={reset}>
        Retry
      </button>
    </div>
  );
}

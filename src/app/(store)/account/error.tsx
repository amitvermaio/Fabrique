"use client";
export default function AccountError({ reset }: { reset: () => void }) {
  return (
    <div role="alert">
      Unable to load this section.{" "}
      <button className="underline" onClick={reset}>
        Try again
      </button>
    </div>
  );
}

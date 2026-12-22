"use client";
import Link from "next/link";
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en" style={{ colorScheme: "light" }}>
      <body style={{ margin: 0, background: "#fcfbf8", color: "#191e22" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "grid",
            placeContent: "center",
            textAlign: "center",
            padding: "0 24px",
          }}
        >
          <p>FABRIQUE · 500</p>
          <h1>Something went wrong</h1>
          <p>
            Please try again. If you just paid, check your orders before
            retrying checkout.
          </p>
          <button
            style={{
              padding: 14,
              background: "#191e22",
              color: "white",
              marginBottom: 20,
            }}
            onClick={reset}
          >
            Try again
          </button>
          <Link href="/">Return home</Link>
        </main>
      </body>
    </html>
  );
}

"use client";
import { ThemeProvider, useTheme } from "next-themes";
import { Toaster } from "sonner";
import { ShoppingSync } from "./ShoppingSync";
import { Suspense } from "react";

function Notifications() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster theme={resolvedTheme === "dark" ? "dark" : "light"} closeButton />
  );
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
      <Suspense fallback={null}>
        <ShoppingSync />
      </Suspense>
      <Notifications />
    </ThemeProvider>
  );
}

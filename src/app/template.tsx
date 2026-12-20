"use client";
import { useAnimate } from "framer-motion/mini";
import { useEffect } from "react";

export default function Template({ children }: { children: React.ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      void animate(scope.current, { opacity: [0.92, 1] }, { duration: 0.25 });
  }, [scope, animate]);
  return <div ref={scope}>{children}</div>;
}

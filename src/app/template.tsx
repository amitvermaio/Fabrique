"use client";
import { useAnimate } from "framer-motion/mini";
import { useEffect } from "react";

let visited = false;
export default function Template({ children }: { children: React.ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    if (!visited) {
      visited = true;
      return;
    }
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      void animate(scope.current, { opacity: [0.92, 1] }, { duration: 0.25 });
  }, [scope, animate]);
  return <div ref={scope}>{children}</div>;
}

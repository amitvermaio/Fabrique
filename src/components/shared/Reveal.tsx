"use client";
import { useAnimate } from "framer-motion/mini";
import { useEffect } from "react";

export function Reveal({ children }: { children: React.ReactNode }) {
  const [scope, animate] = useAnimate<HTMLDivElement>();
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        void animate(
          scope.current,
          {
            transform: ["translateY(16px)", "translateY(0px)"],
            opacity: [0.65, 1],
          },
          { duration: 0.55, ease: "easeOut" },
        );
    });
    observer.observe(scope.current);
    return () => observer.disconnect();
  }, [scope, animate]);
  return <div ref={scope}>{children}</div>;
}

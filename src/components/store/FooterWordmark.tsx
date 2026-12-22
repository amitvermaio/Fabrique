"use client";

import { Outfit } from "next/font/google";
import { useEffect, useRef } from "react";
import styles from "./Footer.module.css";

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500"],
  preload: false,
});

export function FooterWordmark() {
  const mark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = mark.current;
    if (
      !node ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add(styles.sweep);
        observer.disconnect();
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={mark}
      aria-hidden="true"
      className={`${styles.mark} ${outfit.className} px-gutter`}
    >
      <svg viewBox="0 0 1000 340" width="100%" className="block">
        <defs>
          <linearGradient id="satin" x2="1" y2=".35">
            <stop stopColor="#555754" />
            <stop offset=".31" stopColor="#878780" />
            <stop offset=".57" stopColor="#626562" />
            <stop offset=".84" stopColor="#807e77" />
            <stop offset="1" stopColor="#585a58" />
          </linearGradient>
          <linearGradient id="glint">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset=".5" stopColor="white" stopOpacity=".27" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <clipPath id="signature">
            <text
              x="0"
              y="235"
              fontSize="308"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
            >
              Fabrique
            </text>
          </clipPath>
        </defs>
        <g clipPath="url(#signature)">
          <rect width="1000" height="340" fill="url(#satin)" />
          <rect
            className={styles.light}
            width="290"
            height="340"
            fill="url(#glint)"
          />
        </g>
      </svg>
    </div>
  );
}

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
    if (!node || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle(styles.visible, entry.isIntersecting);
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
            <stop stopColor="#fff6e6" stopOpacity="0" />
            <stop offset=".18" stopColor="#fff6e6" stopOpacity=".05" />
            <stop offset=".5" stopColor="#fff6e6" stopOpacity=".42" />
            <stop offset=".82" stopColor="#fff6e6" stopOpacity=".05" />
            <stop offset="1" stopColor="#fff6e6" stopOpacity="0" />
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
            x="-75"
            y="-800"
            width="150"
            height="1600"
            fill="url(#glint)"
          />
        </g>
      </svg>
    </div>
  );
}

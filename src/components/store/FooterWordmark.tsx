"use client";

import { useEffect, useRef } from "react";
import styles from "./Footer.module.css";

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
    <div ref={mark} aria-hidden="true" className={styles.mark}>
      <svg viewBox="0 0 1000 189" width="100%" className="block">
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
              x="-5"
              y="198"
              fontSize="267"
              letterSpacing="-5"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
            >
              Fabrique
            </text>
          </clipPath>
        </defs>
        <g clipPath="url(#signature)">
          <rect width="1000" height="200" fill="url(#satin)" />
          <rect
            className={styles.light}
            width="290"
            height="200"
            fill="url(#glint)"
          />
        </g>
      </svg>
    </div>
  );
}

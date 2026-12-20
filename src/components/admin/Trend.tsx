"use client";
import { useState } from "react";
import { money } from "@/lib/catalog";
import { dateText } from "@/lib/order";
import type { Metrics } from "@/schemas/admin";
export function Trend({ daily }: { daily: Metrics["daily"] }) {
  const [index, setIndex] = useState(daily.length - 1);
  const day = daily[index];
  const peak = Math.max(1, ...daily.map((d) => d.revenue));
  const count = Math.max(1, ...daily.map((d) => d.orders));
  const step = 900 / daily.length;
  const x = (i: number) => step * (i + 0.5);
  const y = (i: number) => 145 - (135 * daily[i].revenue) / peak;
  const points = daily.map((_, i) => x(i) + "," + y(i)).join(" ");
  const summary =
    dateText(day.day) +
    " · " +
    money(day.revenue, "INR") +
    " net · " +
    day.orders +
    " orders";
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-4 text-xs">
          <span>━ Net revenue</span>
          <span className="text-accent">▮ Orders</span>
        </div>
        <output className="tabular-nums">{summary}</output>
      </div>
      <div
        className="relative mt-5 h-52"
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setIndex(
            Math.max(
              0,
              Math.min(
                daily.length - 1,
                Math.floor(
                  ((e.clientX - rect.left) / rect.width) * daily.length,
                ),
              ),
            ),
          );
        }}
      >
        <svg
          viewBox="0 0 900 210"
          preserveAspectRatio="none"
          className="h-full w-full text-accent"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="wash" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".25" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[10, 55, 100, 145, 210].map((h) => (
            <path
              key={h}
              d={"M0 " + h + "h900"}
              stroke="currentColor"
              opacity=".18"
            />
          ))}
          <polygon
            points={
              x(0) + ",145 " + points + " " + x(daily.length - 1) + ",145"
            }
            fill="url(#wash)"
          />
          <polyline
            points={points}
            fill="none"
            className="stroke-foreground"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          {daily.map((d, i) => (
            <rect
              key={d.day}
              x={x(i) - step * 0.32}
              width={step * 0.64}
              y={210 - (d.orders / count) * 50}
              height={(d.orders / count) * 50}
              fill="currentColor"
              opacity={index === i ? 1 : 0.45}
            />
          ))}
          <path
            d={"M" + x(index) + " 0v210"}
            stroke="currentColor"
            strokeDasharray="4 3"
          />
        </svg>
        <input
          type="range"
          aria-label="Inspect daily totals"
          aria-valuetext={summary}
          min={0}
          max={daily.length - 1}
          value={index}
          onChange={(e) => setIndex(e.target.valueAsNumber)}
          className="absolute inset-0 h-full w-full cursor-crosshair opacity-0 focus-visible:opacity-20"
        />
      </div>
      <div className="mt-3 flex justify-between text-xs text-muted-foreground">
        <span>{dateText(daily[0].day)}</span>
        {dateText(daily[daily.length - 1].day)}
      </div>
    </div>
  );
}

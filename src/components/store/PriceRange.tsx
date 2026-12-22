import type { Filters } from "@/schemas/catalog";
import s from "./Listing.module.css";

export function PriceRange({
  draft,
  change,
  ceiling,
  invalid,
}: {
  draft: Filters;
  change: (patch: Partial<Filters>) => void;
  ceiling: number;
  invalid: boolean;
}) {
  const low = Number(draft.min || 0),
    high = Number(draft.max || ceiling);
  const end = Math.max(ceiling, low, high);
  return (
    <>
      <div className={s.range}>
        <div>
          <span
            style={{
              left: Math.min(100, (low / end) * 100) + "%",
              right: (1 - high / end) * 100 + "%",
            }}
          />
        </div>
        <input
          type="range"
          aria-label="Lower price limit"
          min="0"
          max={end}
          step="0.01"
          value={Math.min(low, end)}
          style={{ zIndex: low === 0 ? 0 : 1 }}
          onChange={(e) =>
            change({ min: String(Math.min(high, Number(e.target.value))) })
          }
        />
        <input
          type="range"
          aria-label="Upper price limit"
          min="0"
          max={end}
          step="0.01"
          value={high}
          onChange={(e) =>
            change({ max: String(Math.max(low, Number(e.target.value))) })
          }
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {(["min", "max"] as const).map((key) => (
          <label key={key} className="min-w-0 text-sm">
            {key === "min" ? "Minimum price" : "Maximum price"}
            <span className="mt-2 flex h-12 w-full min-w-0 items-center gap-2 rounded-sm border border-input px-3 focus-within:border-accent">
              <span aria-hidden="true">₹</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                max="9999999.99"
                step="0.01"
                className="h-9 w-full min-w-0 flex-1 text-base tabular-nums"
                placeholder={key === "min" ? "0" : String(ceiling)}
                value={draft[key] ?? ""}
                aria-invalid={invalid}
                onChange={(e) => change({ [key]: e.target.value || undefined })}
              />
            </span>
          </label>
        ))}
      </div>
      {invalid && (
        <p role="alert" className="mt-2 text-red-800">
          Minimum price must not exceed maximum price.
        </p>
      )}
    </>
  );
}

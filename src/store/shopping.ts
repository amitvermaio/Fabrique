"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Panel = "search" | "saved" | "cart" | "catalog" | null;
type Shopping = {
  saved: string[];
  quantities: Record<string, number>;
  toggle: (id: string) => void;
  setQuantity: (id: string, count: number) => void;
  panel: Panel;
  collection: string | null;
  open: (panel: Panel, collection?: string) => void;
};
export const useShopping = create<Shopping>()(
  persist(
    (set) => ({
      saved: [],
      quantities: {},
      panel: null,
      collection: null,
      open: (panel, collection) =>
        set({ panel, collection: collection ?? null }),
      toggle: (id) =>
        set(({ saved }) => ({
          saved: saved.includes(id)
            ? saved.filter((x) => x !== id)
            : [...saved, id],
        })),
      setQuantity: (id, count) =>
        set(({ quantities }) => {
          const next = { ...quantities };
          if (count > 0) next[id] = Math.min(99, count);
          else delete next[id];
          return { quantities: next };
        }),
    }),
    {
      name: "fabrique-shopping-v1",
      skipHydration: true,
      partialize: ({ saved, quantities }) => ({ saved, quantities }),
    },
  ),
);

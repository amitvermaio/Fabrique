"use client";
import { create } from "zustand";
import { compareIds } from "@/lib/discovery";
const key = "fabrique-personalisation";
const historyKey = "fabrique-recent-products";
const compareKey = "fabrique-compare";
function read(storage: Storage, key: string): string[] {
  const data: unknown = JSON.parse(storage.getItem(key) ?? "[]");
  return Array.isArray(data)
    ? [...new Set(data.filter((v): v is string => typeof v === "string"))]
    : [];
}
export const useDiscovery = create<{
  consent: "yes" | "no" | null;
  loaded: boolean;
  recent: string[];
  compared: string[];
  init: () => void;
  choose: (ok: boolean) => void;
  visit: (id: string) => void;
  toggle: (id: string) => void;
}>((set, get) => ({
  consent: null,
  loaded: false,
  recent: [],
  compared: [],
  init() {
    try {
      const saved = localStorage.getItem(key);
      const consent = saved === "yes" || saved === "no" ? saved : null;
      set({
        loaded: true,
        consent,
        recent:
          consent === "yes" ? read(localStorage, historyKey).slice(0, 8) : [],
        compared: read(sessionStorage, compareKey).slice(0, 4),
      });
    } catch {
      set({ loaded: true });
    }
  },
  choose(ok) {
    const consent = ok ? "yes" : "no";
    set({ consent, recent: ok ? get().recent : [] });
    try {
      localStorage.setItem(key, consent);
      if (!ok) {
        localStorage.removeItem(historyKey);
        localStorage.removeItem("fabrique-recent-searches");
      }
    } catch {}
  },
  visit(id) {
    if (get().consent !== "yes") return;
    const recent = [id, ...get().recent.filter((x) => x !== id)].slice(0, 8);
    set({ recent });
    try {
      localStorage.setItem(historyKey, JSON.stringify(recent));
    } catch {}
  },
  toggle(id) {
    const compared = compareIds(get().compared, id);
    set({ compared });
    try {
      sessionStorage.setItem(compareKey, JSON.stringify(compared));
    } catch {}
  },
}));

"use client";
import { create } from "zustand";
import { toast } from "sonner";
import { emptyBasket } from "@/lib/emptyBasket";
import type { Action, Basket } from "@/schemas/cart";
import { shopping, type ShoppingData } from "@/server/actions/shopping";

export type Panel = "search" | "saved" | "cart" | "catalog" | null;
type Shopping = Basket &
  Omit<ShoppingData, "basket"> & {
    panel: Panel;
    collection: string | null;
    ready: boolean;
    busy: boolean;
    error: string | null;
    open: (panel: Panel, collection?: string) => void;
    toggle: (id: string) => Promise<boolean>;
    send: (action: Action) => Promise<boolean>;
  };
const key = "fabrique-shopping-v1";
let memory: { state: Basket; token: string } | null = null;
async function loadGuest() {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return (memory = null);
    const stored = JSON.parse(raw);
    const { basket, guestToken } = await import("@/schemas/cart");
    const state = basket.parse(stored.state);
    const id = guestToken.safeParse(stored.token);
    if (!id.success) return saveGuest(state);
    return (memory = { state, token: id.data });
  } catch {
    return memory;
  }
}
function saveGuest(state: Basket) {
  memory = { state, token: crypto.randomUUID() };
  try {
    localStorage.setItem(key, JSON.stringify(memory));
  } catch {
    /* Keep the in-memory cart when storage is disabled. */
  }
  return memory;
}
async function clearGuest(token?: string) {
  if (!token || (await loadGuest())?.token !== token) return;
  memory = null;
  try {
    localStorage.removeItem(key);
  } catch {
    /* The server also protects against merge replays. */
  }
}
let queue = Promise.resolve(false);
export async function guestCartToken() {
  return (await loadGuest())?.token ?? null;
}
let generation = 0;
export const useShopping = create<Shopping>((set, get) => ({
  ...emptyBasket(),
  viewer: null,
  quote: null,
  rates: [],
  stock: {},
  notice: null,
  error: null,
  panel: null,
  collection: null,
  ready: false,
  busy: false,
  open: (panel, collection) => {
    set({ panel, collection: collection ?? null });
    if (panel === "cart" || panel === "saved")
      void get().send({ type: "refresh" });
  },
  toggle: async (id) => {
    const save = !get().saved.includes(id);
    const ok = await get().send({ type: "favorite", id, save });
    if (ok) toast(save ? "Saved to wishlist" : "Removed from wishlist");
    return ok;
  },
  send: (action) => {
    const scope = generation;
    async function run() {
      if (scope !== generation) return false;
      const guest = await loadGuest();
      if (scope !== generation) return false;
      const viewer = get().viewer;
      set({ busy: true, error: null, notice: null });
      try {
        const result = await shopping({
          action,
          viewer,
          guest: guest?.state ?? null,
          token: guest?.token ?? crypto.randomUUID(),
        });
        if (scope !== generation) return false;
        if (!result.ok) throw Error(result.error);
        const { basket: next, ...data } = result.data;
        if (data.viewer) {
          await clearGuest(guest?.token);
          if (scope !== generation) return false;
        } else if (
          action.type !== "refresh" ||
          (guest && JSON.stringify(guest.state) !== JSON.stringify(next))
        )
          saveGuest(next);
        set({ ...next, ...data, ready: true, busy: false });
        if (data.notice) toast(data.notice);
        return !data.quote?.couponError || action.type !== "coupon";
      } catch (e) {
        if (scope !== generation) return false;
        const error =
          e instanceof Error && e.message.length < 150
            ? e.message
            : "Unable to update your cart.";
        set({ error, busy: false });
        if (action.type !== "refresh") toast.error(error);
        return false;
      }
    }
    queue = queue.then(run, run);
    return queue;
  },
}));
export function resetShopping() {
  generation++;
  useShopping.setState({
    busy: false,
    ...emptyBasket(),
    viewer: null,
    quote: null,
    rates: [],
    stock: {},
    ready: false,
    error: null,
    notice: null,
    panel: null,
  });
}

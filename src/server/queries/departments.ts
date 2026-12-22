import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./publicClient";

export async function departments() {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  const { data, error } = await publicClient()
    .from("categories")
    .select("id,parent_id,name,slug")
    .order("name");
  if (error) throw error;
  return data;
}

export function categoryTrail(
  rows: Awaited<ReturnType<typeof departments>>,
  slug?: string,
) {
  const trail: typeof rows = [];
  const seen = new Set<string>();
  let current = rows.find((row) => row.slug === slug);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    trail.unshift(current);
    const parent = current.parent_id;
    current = rows.find((row) => row.id === parent);
  }
  return trail;
}

// Flat departments have no type field. Prefer assigned children whenever present.
const types: [RegExp, string][] = [
  [/\b(tee|t[ -]?shirt)s?\b/i, "T-shirts"],
  [/\bpolo/i, "Polos"],
  [/\bshirts?\b/i, "Shirts"],
  [/jacket|blazer|coat|parka/i, "Jackets & coats"],
  [/jeans|trouser|chino|jogger|pants/i, "Trousers"],
  [/pullover|knit|sweater|cardigan/i, "Knitwear"],
  [/hoodie|sweatshirt/i, "Sweatshirts"],
  [/shorts/i, "Shorts"],
  [/dress/i, "Dresses"],
  [/tunic|tank|blouse|\btop\b/i, "Tops"],
  [/skirt/i, "Skirts"],
  [/overall|dungaree/i, "Overalls"],
  [/pyjama|pajama/i, "Sleepwear"],
  [/bag|tote|backpack|crossbody/i, "Bags"],
  [/aviator|sunglasses/i, "Eyewear"],
  [/cap|beanie|\bhat\b/i, "Hats"],
  [/scarf/i, "Scarves"],
  [/watch/i, "Watches"],
];

export function garmentType(name: string) {
  return types.find(([pattern]) => pattern.test(name))?.[1] ?? "Other";
}

import { readFileSync, existsSync } from "node:fs";
import { it, expect } from "vitest";
import { seedPhoto } from "@/server/queries/seedPhotos";

it("assigns a distinct local image to each demo item without overriding new photography", () => {
  const seed = readFileSync("supabase/seed.sql", "utf8");
  const tiles = new Set<string>();
  for (const [, name, id] of seed.matchAll(
    /\(\d+,'\w+','([^']+)','[^']+',\d+,'([^']+)'/g,
  )) {
    const slug = name.toLowerCase().replaceAll(" ", "-");
    const photo = seedPhoto(
      slug,
      `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=85`,
    );
    expect(photo).toBeDefined();
    expect(existsSync("public" + photo!.sheet)).toBe(true);
    expect(photo!.index).toBeGreaterThanOrEqual(0);
    expect(photo!.index).toBeLessThan(10);
    tiles.add(photo!.sheet + photo!.index);
    expect(
      seedPhoto(slug, "https://images.unsplash.com/photo-new"),
    ).toBeUndefined();
  }
  expect(tiles.size).toBe(40);
});

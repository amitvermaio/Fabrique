import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("component class names", () => {
  it("allows a caller to override a default without losing responsive styling", () => {
    expect(cn("px-5 md:px-8 text-sm", "px-7")).toBe("md:px-8 text-sm px-7");
  });
  it("omits disabled conditional classes", () => {
    expect(cn("flex", { "dark:hidden": false, "gap-2": true })).toBe(
      "flex gap-2",
    );
  });
});

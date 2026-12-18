import { describe, it, expect } from "vitest";
import { authSchema, callbackSchema } from "@/schemas/auth";
describe("authentication inputs", () => {
  it("rejects malformed addresses and short new passwords", () => {
    for (const mode of ["magic", "forgot", "login", "register"])
      expect(
        authSchema.safeParse({
          mode,
          email: "invalid",
          password: "long-password",
        }).success,
      ).toBe(false);
    for (const mode of ["register", "reset"])
      expect(
        authSchema.safeParse({
          mode,
          email: "test@example.org",
          password: "short",
        }).success,
      ).toBe(false);
  });
  it("discards privileges and caller-controlled redirects", () => {
    expect(
      authSchema.parse({
        mode: "register",
        role: "admin",
        email: " tester@example.org ",
        password: "long-password",
      }),
    ).toEqual({
      mode: "register",
      email: "tester@example.org",
      password: "long-password",
    });
    expect(
      callbackSchema.parse({ code: "opaque", next: "https://example.org" }),
    ).toEqual({ code: "opaque", flow: "account" });
    expect(
      callbackSchema.safeParse({ code: "opaque", flow: "https://example.org" })
        .success,
    ).toBe(false);
  });
});

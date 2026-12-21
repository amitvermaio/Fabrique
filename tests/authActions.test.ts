vi.mock("@/server/rateLimit", () => ({
  permit: async () => true,
  slowDown: "Wait",
}));
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { authenticate } from "@/server/actions/auth";

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  signInWithOtp: vi.fn(),
  getUser: vi.fn(),
  updateUser: vi.fn(),
  signInWithOAuth: vi.fn(),
}));
vi.mock("@/lib/supabase/server", () => ({
  serverClient: async () => ({ auth }),
}));
vi.mock("@/lib/supabase/config", () => ({
  publicConfig: () => ({ url: "https://example.org", key: "test" }),
}));
const email = "test@example.org";
const password = "test-password";
const callback = "https://store.example.org/auth/callback";

describe("auth actions", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://store.example.org");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetAllMocks();
  });
  it("only accepts validated credentials and never forwards role metadata", async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: null });
    expect(
      (await authenticate({ mode: "register", email, password, role: "admin" }))
        .ok,
    ).toBe(true);
    expect(auth.signUp).toHaveBeenCalledWith({
      email,
      password,
      options: { emailRedirectTo: callback },
    });
    expect(
      (await authenticate({ mode: "login", email, password: "" })).ok,
    ).toBe(false);
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
    auth.signInWithPassword.mockResolvedValue({ error: null });
    expect(await authenticate({ mode: "login", email, password })).toEqual({
      ok: true,
      data: { destination: "/account" },
    });
  });
  it("does not register a new account from a magic link request", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    await authenticate({ mode: "magic", email });
    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email,
      options: { shouldCreateUser: false, emailRedirectTo: callback },
    });
  });
  it("routes recovery separately and verifies identity before updating", async () => {
    auth.resetPasswordForEmail.mockResolvedValue({ error: null });
    await authenticate({ mode: "forgot", email });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(email, {
      redirectTo: callback + "?flow=reset",
    });
    auth.getUser
      .mockResolvedValueOnce({ data: { user: null } })
      .mockResolvedValueOnce({ data: { user: { id: "test" } } });
    expect((await authenticate({ mode: "reset", password })).ok).toBe(false);
    expect(auth.updateUser).not.toHaveBeenCalled();
    auth.updateUser.mockResolvedValue({ error: null });
    expect((await authenticate({ mode: "reset", password })).ok).toBe(true);
  });
  it("requests Google only when enabled and uses a fixed callback", async () => {
    const settings = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ external: { google: false } }))
      .mockResolvedValueOnce(Response.json({ external: { google: true } }));
    vi.stubGlobal("fetch", settings);
    expect((await authenticate({ mode: "google" })).ok).toBe(false);
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();
    auth.signInWithOAuth.mockResolvedValue({
      data: { url: "https://example.org/authorize" },
      error: null,
    });
    expect((await authenticate({ mode: "google" })).ok).toBe(true);
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: callback, skipBrowserRedirect: true },
    });
  });
});

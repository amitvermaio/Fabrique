import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const mode = process.argv[2];
if (!["seed", "dev", "fixture", "hosted"].includes(mode) || process.env.VERCEL)
  throw Error("Local demo only");
const status = JSON.parse(
  execFileSync(
    process.execPath,
    ["node_modules/supabase/dist/supabase.js", "status", "-o", "json"],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  ),
);
if (
  status.API_URL !== "http://127.0.0.1:54321" ||
  !status.SERVICE_ROLE_KEY ||
  !status.ANON_KEY
)
  throw Error("Start the local Fabrique Supabase project first.");
const db = createClient(status.API_URL, status.SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const users = [
  {
    role: "admin",
    email: "admin@fabrique.example",
    name: "Demo Owner",
    password: "Local-Owner-4242!",
  },
  {
    role: "customer",
    email: "customer@fabrique.example",
    name: "Demo Customer",
    password: "Local-Buyer-4242!",
  },
];
async function seed() {
  execFileSync(
    "docker",
    [
      "exec",
      "-i",
      "supabase_db_fabrique",
      "psql",
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-v",
      "ON_ERROR_STOP=1",
      "-q",
    ],
    {
      input: readFileSync("supabase/seed.sql"),
      stdio: ["pipe", "ignore", "inherit"],
    },
  );
  for (const { role, email, name, password } of users) {
    const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
    if (error) throw error;
    let user = data.users.find((row) => row.email === email);
    if (user && user.app_metadata.fabrique_demo !== role)
      throw Error("Refusing to change an unrelated account");
    if (!user) {
      const result = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
        app_metadata: { fabrique_demo: role },
      });
      if (result.error) throw result.error;
      user = result.data.user;
    }
    const profile = await db
      .from("profiles")
      .select("role,blocked")
      .eq("id", user.id)
      .single();
    if (profile.error) throw profile.error;
    if (profile.data.role !== role || profile.data.blocked) {
      const changed = await db
        .from("profiles")
        .update({ role, blocked: false })
        .eq("id", user.id)
        .select("role")
        .single();
      if (changed.error || changed.data.role !== role)
        throw Error("Demo profile setup failed");
    }
    process.stdout.write("Local " + role + " ready: " + email + "\n");
  }
}
await seed();
if (mode !== "seed") {
  const fixture = mode === "fixture";
  if (!fixture && existsSync(".env.local")) process.loadEnvFile(".env.local");
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: status.ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
    NEXT_PUBLIC_SITE_URL: fixture
      ? "http://127.0.0.1:3100"
      : "http://127.0.0.1:3000",
    TRUSTED_IP_HEADER: "",
    E2E_STRIPE_MODE: mode === "dev" ? "" : mode,
    E2E_PRODUCTION: "1",
  };
  if (fixture)
    Object.assign(env, {
      STRIPE_SECRET_KEY: "sk_test_fabrique_local_fixture",
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: "",
      STRIPE_WEBHOOK_SECRET: "whsec_" + randomBytes(24).toString("hex"),
    });
  if (
    mode === "hosted" &&
    (!env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ||
      !env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"))
  )
    throw Error("Set Stripe test and listener secrets in .env.local");
  for (const u of users) {
    env["E2E_" + u.role + "_EMAIL"] = u.email;
    env["E2E_" + u.role + "_PASSWORD"] = u.password;
  }
  if (mode !== "dev")
    Object.assign(env, {
      RESEND_API_KEY: "re_local_fixture",
      RESEND_BASE_URL: "http://127.0.0.1:3199",
      EMAIL_FROM: "Fabrique <demo@fabrique.example>",
      CRON_SECRET: "",
    });
  function run(...args) {
    const child = spawnSync(
      process.execPath,
      [process.env.npm_execpath, ...args],
      { env, stdio: "inherit" },
    );
    if (child.status !== 0) process.exit(child.status ?? 1);
  }
  if (mode === "dev") run("dev", "--hostname", "127.0.0.1");
  else {
    run("build");
    run(
      "e2e",
      ...(fixture
        ? ["--workers=2", ...process.argv.slice(3)]
        : ["e2e/purchase.spec.ts", "--project=desktop", "--workers=1"]),
    );
  }
}

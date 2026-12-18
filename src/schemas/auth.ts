import { z } from "zod";
const email = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email("Enter a valid email address."));
const password = z.string().min(8, "Use at least 8 characters.").max(128);
export const authSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("login"),
    email,
    password: z.string().min(1, "Enter your password.").max(128),
  }),
  z.object({ mode: z.literal("register"), email, password }),
  z.object({ mode: z.literal("forgot"), email }),
  z.object({ mode: z.literal("magic"), email }),
  z.object({ mode: z.literal("reset"), password }),
  z.object({ mode: z.literal("google") }),
]);
export type AuthMode = Exclude<z.infer<typeof authSchema>["mode"], "google">;
export const callbackSchema = z.object({
  code: z.string().min(1).max(2048),
  flow: z.enum(["reset", "account"]).default("account"),
});

import { z } from "zod";
import { newsletterEmail } from "./newsletter";
export const contact = z.object({
  name: z.string().trim().min(1).max(100),
  email: newsletterEmail,
  body: z
    .string()
    .trim()
    .min(10, "Please include at least 10 characters.")
    .max(3000),
  website: z.literal(""),
});

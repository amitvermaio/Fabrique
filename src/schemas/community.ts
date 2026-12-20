import { z } from "zod";
const message = {
  id: z.uuid(),
  body: z.string().trim().min(1, "Add a message.").max(2000),
};
export const contribution = z.discriminatedUnion("kind", [
  z.object({ ...message, kind: z.literal("question") }),
  z.object({ ...message, kind: z.literal("answer") }),
  z.object({
    ...message,
    kind: z.literal("review"),
    rating: z.coerce.number().int().min(1).max(5),
    name: z.string().trim().min(1, "Enter your display name.").max(60),
    photo: z
      .file()
      .max(750000)
      .mime(["image/jpeg", "image/png", "image/webp"])
      .optional(),
  }),
  z.object({
    kind: z.literal("vote"),
    id: z.uuid(),
    vote: z.enum(["add", "remove"]),
  }),
]);

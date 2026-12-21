import { z } from "zod";
import { adminSession } from "@/server/queries/settings";
import { record } from "@/server/queries/management";
import { uploadCatalog } from "@/server/catalogStorage";
export async function POST(req: Request) {
  const db = await adminSession();
  if (!db)
    return Response.json(
      { ok: false, error: "Admin required" },
      { status: 403 },
    );
  const origin = z
    .url({ protocol: /^https?$/ })
    .safeParse(req.headers.get("origin"));
  if (
    !origin.success ||
    new URL(origin.data).host !== req.headers.get("host") ||
    !z
      .string()
      .regex(/^\d{1,8}$/)
      .transform(Number)
      .pipe(z.int().positive().max(10500000))
      .safeParse(req.headers.get("content-length")).success
  )
    return Response.json(
      { ok: false, error: "Check upload origin and file size." },
      { status: 400 },
    );
  try {
    const file = z
      .file()
      .min(1)
      .max(10485760)
      .parse((await req.formData()).get("file"));
    await record(db, "products", "upload");
    return Response.json({ ok: true, data: await uploadCatalog(file) });
  } catch {
    return Response.json(
      {
        ok: false,
        error:
          "Upload failed. Use a valid image or self-contained GLB under 10 MiB.",
      },
      { status: 400 },
    );
  }
}

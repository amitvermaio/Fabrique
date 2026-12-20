import sharp from "sharp";
import { z } from "zod";
const resource = z.object({ uri: z.never().optional() });
const scene = z.object({
  asset: z.object({ version: z.literal("2.0") }),
  buffers: z.array(resource).length(1),
  images: z.array(resource).optional(),
  meshes: z.array(z.unknown()).min(1),
});
export function validGlb(data: Buffer) {
  if (
    data.length < 28 ||
    data.toString("ascii", 0, 4) !== "glTF" ||
    data.readUInt32LE(4) !== 2 ||
    data.readUInt32LE(8) !== data.length ||
    data.toString("ascii", 16, 20) !== "JSON"
  )
    return false;
  const end = 20 + data.readUInt32LE(12);
  if (
    end + 8 > data.length ||
    data.toString("ascii", end + 4, end + 8) !== "BIN\0" ||
    data.readUInt32LE(end) + end + 8 !== data.length
  )
    return false;
  try {
    return scene.safeParse(JSON.parse(data.toString("utf8", 20, end))).success;
  } catch {
    return false;
  }
}
export async function prepareMedia(file: File) {
  if (!file.size || file.size > 10485760)
    throw Error("Each file must be under 10 MiB.");
  const data = Buffer.from(await file.arrayBuffer());
  if (file.name.toLowerCase().endsWith(".glb")) {
    if (!validGlb(data))
      throw Error("Use a self-contained GLB 2.0 with embedded textures.");
    return { data, extension: "glb", contentType: "model/gltf-binary" };
  }
  const photo = sharp(data, { limitInputPixels: 40000000 });
  if (
    !["jpeg", "png", "webp", "avif", "heif"].includes(
      (await photo.metadata()).format,
    )
  )
    throw Error("Unsupported image.");
  return {
    data: await photo
      .rotate()
      .resize({
        width: 2200,
        height: 2600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 88 })
      .toBuffer(),
    extension: "webp",
    contentType: "image/webp",
  };
}

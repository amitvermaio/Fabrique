import "server-only";
import { serviceClient } from "@/lib/supabase/admin";
import { prepareMedia } from "./catalogMedia";
export async function uploadCatalog(file: File) {
  const { data, extension, contentType } = await prepareMedia(file);
  const bucket = serviceClient().storage.from("fabrique-catalog");
  const result = await bucket.upload(
    crypto.randomUUID() + "." + extension,
    data,
    { contentType, cacheControl: "31536000" },
  );
  if (result.error) throw result.error;
  return bucket.getPublicUrl(result.data.path).data.publicUrl;
}

export function catalogAsset(value: string, model = false) {
  const project = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const root = project + "/storage/v1/object/public/fabrique-catalog/";
  if (!model && value.startsWith("https://images.unsplash.com/photo-"))
    return true;
  return (
    !!project &&
    value.startsWith(root) &&
    new RegExp("^[a-f0-9-]{36}\\." + (model ? "glb" : "webp") + "$").test(
      value.slice(root.length),
    )
  );
}

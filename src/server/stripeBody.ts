const maxBytes = 1024 * 1024;
export async function stripeBody(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || signature.length > 4096 || !request.body) return 400;
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return 415;
  if (Number(request.headers.get("content-length")) > maxBytes) return 413;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    raw = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > maxBytes) {
        void reader.cancel().catch(() => {});
        return 413;
      }
      raw += decoder.decode(value, { stream: true });
    }
    return { raw: raw + decoder.decode(), signature };
  } catch {
    return 400;
  } finally {
    reader.releaseLock();
  }
}

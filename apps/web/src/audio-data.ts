export async function textDigest(text: string): Promise<string> {
  return hex(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)),
  );
}
function hex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}
export async function readVerifiedAudio(
  src: string,
  sha256: string,
  signal: AbortSignal,
): Promise<Blob> {
  const response = await fetch(src, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    cache: "no-cache",
  });
  if (!response.ok || !response.body) throw new Error("Audio unavailable");
  const limit = 20 * 1024 * 1024;
  if (Number(response.headers.get("content-length")) > limit) {
    await response.body.cancel();
    throw new Error("Audio size limit exceeded");
  }
  const reader = response.body.getReader(),
    chunks: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > limit) throw new Error("Audio size limit exceeded");
      chunks.push(new Uint8Array(chunk.value));
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  if (hex(await crypto.subtle.digest("SHA-256", bytes)) !== sha256)
    throw new Error("Audio integrity check failed");
  return new Blob([bytes], { type: "audio/wav" });
}

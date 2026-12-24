export function readStored(
  storage: Pick<Storage, "getItem"> | undefined,
  key: string,
): string | null {
  try {
    const source =
      storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    if (!source) return null;
    return source.getItem(key);
  } catch {
    return null;
  }
}

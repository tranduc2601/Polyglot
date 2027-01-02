const MAX_SAVED_HANZI = 60;
const HANZI_CHAR_RE = /\p{Script=Han}/gu;

export function savedHanziStorageKey(userId: string): string {
  return `polyglot.hanzi-saved.${encodeURIComponent(userId || "guest")}`;
}

export function extractHanziChars(input: string): string[] {
  const matches = input.match(HANZI_CHAR_RE) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const ch of matches) {
    if (!seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  return out;
}

export function readSavedHanzi(
  userId: string,
  storage: Pick<Storage, "getItem"> | null = typeof localStorage !== "undefined" ? localStorage : null,
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(savedHanziStorageKey(userId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      for (const ch of extractHanziChars(item)) {
        if (!seen.has(ch)) {
          seen.add(ch);
          out.push(ch);
          if (out.length >= MAX_SAVED_HANZI) return out;
        }
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function writeSavedHanzi(
  userId: string,
  chars: readonly string[],
  storage: Pick<Storage, "setItem"> | null = typeof localStorage !== "undefined" ? localStorage : null,
): string[] {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of chars) {
    for (const ch of extractHanziChars(item)) {
      if (!seen.has(ch)) {
        seen.add(ch);
        clean.push(ch);
        if (clean.length >= MAX_SAVED_HANZI) break;
      }
    }
    if (clean.length >= MAX_SAVED_HANZI) break;
  }
  try {
    storage?.setItem(savedHanziStorageKey(userId), JSON.stringify(clean));
  } catch {}
  return clean;
}

export function saveHanziFromTerm(
  userId: string,
  term: string,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage !== "undefined" ? localStorage : null,
): string[] {
  const incoming = extractHanziChars(term);
  const current = readSavedHanzi(userId, storage);
  if (incoming.length === 0) return current;
  const fresh = incoming.filter((ch) => !current.includes(ch));
  const next = [...fresh, ...current].slice(0, MAX_SAVED_HANZI);
  return writeSavedHanzi(userId, next, storage);
}

export function removeSavedHanzi(
  userId: string,
  char: string,
  storage: Pick<Storage, "getItem" | "setItem"> | null = typeof localStorage !== "undefined" ? localStorage : null,
): string[] {
  const next = readSavedHanzi(userId, storage).filter((ch) => ch !== char);
  return writeSavedHanzi(userId, next, storage);
}

export function isTermSavedInHanzi(saved: readonly string[], term: string): boolean {
  const chars = extractHanziChars(term);
  return chars.length > 0 && chars.every((ch) => saved.includes(ch));
}

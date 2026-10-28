import { useEffect, useState } from "react";
import { loadHanziDictionary } from "./sino-vietnamese-dictionary.js";

export function useHanziDictionary(enabled: boolean) {
  const [revision, retry] = useState(0);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    setStatus("loading");
    loadHanziDictionary().then(
      () => { if (active) setStatus("ready"); },
      () => { if (active) setStatus("error"); },
    );
    return () => { active = false; };
  }, [enabled, revision]);
  return { status, retry: () => retry(value => value + 1) };
}

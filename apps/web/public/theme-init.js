(() => {
  let mode = "system";
  let preset = "noir-gold";
  try {
    const saved = localStorage.getItem("polyglot.theme.active");
    if (saved === "light" || saved === "dark" || saved === "system") mode = saved;
    const savedPreset = localStorage.getItem("polyglot.themePreset.active");
    if (
      savedPreset === "noir-gold" ||
      savedPreset === "obsidian-navy" ||
      savedPreset === "emerald-jade" ||
      savedPreset === "sapphire-ivory"
    ) {
      preset = savedPreset;
    }
  } catch {}
  const dark =
    mode === "dark" ||
    (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  const bgMap = {
    "noir-gold": dark ? "#060608" : "#FAFAFA",
    "obsidian-navy": dark ? "#050811" : "#F4F7FB",
    "emerald-jade": dark ? "#060F0D" : "#F3FAF7",
    "sapphire-ivory": dark ? "#090C14" : "#F8FAFC",
  };
  const root = document.documentElement;
  root.dataset.theme = dark ? "dark" : "light";
  root.dataset.themeMode = mode;
  root.dataset.themePreset = preset;
  root.style.colorScheme = dark ? "dark" : "light";
  root.style.backgroundColor = bgMap[preset] || (dark ? "#060608" : "#FAFAFA");
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", root.style.backgroundColor);
  }
})();

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const REPO_ROOT = process.cwd();

test("CLEANUP-AMBER-01: ci-guardrails removes LEGACY_AMBER_HEX_ALLOWLIST completely", () => {
  const src = readFileSync(join(REPO_ROOT, "scripts", "ci-guardrails.mjs"), "utf8");
  assert.equal(src.includes("LEGACY_AMBER_HEX_ALLOWLIST"), false);
});

test("CLEANUP-AMBER-02: app-icons and living-flame-effect contain no legacy amber hexes", () => {
  const appIcons = readFileSync(
    join(REPO_ROOT, "apps", "web", "src", "app-icons.tsx"),
    "utf8",
  );
  const flame = readFileSync(
    join(REPO_ROOT, "apps", "web", "src", "living-flame-effect.tsx"),
    "utf8",
  );
  assert.equal(/#(?:F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB)\b/i.test(appIcons), false);
  assert.equal(/#(?:F59E0B|D97706|B45309|FBBF24|FCD34D|FDE68A|FFFBEB)\b/i.test(flame), false);
  assert.match(appIcons, /amber:\s*"#E05A47"/);
  assert.match(flame, /fill="#FAF6F0"/);
});

test("CLEANUP-AUTH3D-01: auth-core.css scopes the underline :focus rule strictly to 2D Basic mode", () => {
  const css = readFileSync(join(REPO_ROOT, "apps", "web", "src", "auth-core.css"), "utf8");
  assert.match(
    css,
    /html:root:root:root:not\(\[data-presentation-mode="cinematic"\]\)\s+body\s+\.auth-layout\[data-auth-mode="basic"\]\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input:not\(\[type="checkbox"\]\):focus/,
  );
  assert.match(
    css,
    /html:root:root:root:not\(\[data-presentation-mode="cinematic"\]\)\s+body\s+\.auth-layout\[data-auth-mode="basic"\]\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input:not\(\[type="checkbox"\]\):focus-visible/,
  );
  const unscopedFocusRe =
    /html:root:root:root\s+body\s+\.auth-layout\s+\.auth-form\.auth-card-liquid\s+\.auth-liquid-form\s+input:not\(\[type="checkbox"\]\):focus/;
  assert.equal(unscopedFocusRe.test(css), false);
});

test("CLEANUP-AUTH3D-02: Mobile 3D .auth-field-stack gap is 10px in auth-3d-cinematic.css and auth-experience.css", () => {
  for (const rel of ["auth-3d-cinematic.css", "auth-experience.css"]) {
    const css = readFileSync(join(REPO_ROOT, "apps", "web", "src", rel), "utf8");
    assert.match(
      css,
      /\.auth-layout\[data-auth-mode="cinematic"\]\s+\.auth-field-stack\s*\{\s*gap:\s*10px\s*!important;\s*\}/,
      `${rel} must set Mobile 3D .auth-field-stack gap to 10px`,
    );
    assert.match(
      css,
      /\.auth-layout\[data-auth-mode="cinematic"\]:has\(\.cookie-consent-banner\)\s+\.auth-field-stack\s*\{\s*gap:\s*10px\s*!important;\s*\}/,
      `${rel} must set Mobile 3D cookie-banner .auth-field-stack gap to 10px`,
    );
    assert.equal(
      /\.auth-layout\[data-auth-mode="cinematic"\](?::has\(\.cookie-consent-banner\))?\s+\.auth-field-stack\s*\{\s*gap:\s*(?:6|8)px\s*!important;\s*\}/.test(css),
      false,
      `${rel} must not retain stale 6px/8px Mobile 3D .auth-field-stack gap`,
    );
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
type StudyCursorTrailModule = {
  CURSOR_TRAIL_CHANGE_EVENT: string;
  CURSOR_TRAIL_STORAGE_KEY: string;
  CursorTrailToggle: React.ComponentType<{ locale: "vi" | "en" | "zh" }>;
  readCursorTrailEnabled: () => boolean;
  writeCursorTrailEnabled: (enabled: boolean) => boolean;
};

let cachedStudyModule: Promise<StudyCursorTrailModule> | null = null;
function loadStudyModule(): Promise<StudyCursorTrailModule> {
  if (!cachedStudyModule) {
    cachedStudyModule = import(
      new URL("../apps/web/src/study.tsx", import.meta.url).href
    ) as Promise<StudyCursorTrailModule>;
  }
  return cachedStudyModule;
}

function withMockWindow(
  storage: Partial<Storage> | null,
  fn: (dispatched: CustomEvent[]) => void,
) {
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const dispatched: CustomEvent[] = [];
  const mockWindow = {
    localStorage: storage,
    dispatchEvent(event: Event) {
      dispatched.push(event as CustomEvent);
      return true;
    },
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: mockWindow,
  });
  try {
    fn(dispatched);
  } finally {
    if (prevWindow) {
      Object.defineProperty(globalThis, "window", prevWindow);
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
  }
}

test("cursor-trail preference defaults to enabled when unset or unavailable", async () => {
  const {
    CURSOR_TRAIL_CHANGE_EVENT,
    CURSOR_TRAIL_STORAGE_KEY,
    readCursorTrailEnabled,
  } = await loadStudyModule();
  assert.equal(CURSOR_TRAIL_STORAGE_KEY, "polyglot.cursor-trail");
  assert.equal(CURSOR_TRAIL_CHANGE_EVENT, "polyglot:cursor-trail-change");
  assert.equal(readCursorTrailEnabled(), true);

  const backing = new Map<string, string>();
  withMockWindow(
    {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
    },
    () => {
      assert.equal(readCursorTrailEnabled(), true);
    },
  );
});

test("cursor-trail preference reads/writes on/off and dispatches CustomEvent", async () => {
  const { readCursorTrailEnabled, writeCursorTrailEnabled } = await loadStudyModule();
  const backing = new Map<string, string>();
  withMockWindow(
    {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
    },
    (dispatched) => {
      assert.equal(writeCursorTrailEnabled(false), false);
      assert.equal(backing.get("polyglot.cursor-trail"), "off");
      assert.equal(readCursorTrailEnabled(), false);
      assert.equal(dispatched.length, 1);
      assert.equal(dispatched[0]?.type, "polyglot:cursor-trail-change");
      assert.deepEqual(dispatched[0]?.detail, { enabled: false });

      assert.equal(writeCursorTrailEnabled(true), true);
      assert.equal(backing.get("polyglot.cursor-trail"), "on");
      assert.equal(readCursorTrailEnabled(), true);
      assert.equal(dispatched.length, 2);
      assert.equal(dispatched[1]?.type, "polyglot:cursor-trail-change");
      assert.deepEqual(dispatched[1]?.detail, { enabled: true });
    },
  );
});

test("cursor-trail helpers safely handle storage exceptions", async () => {
  const { readCursorTrailEnabled, writeCursorTrailEnabled } = await loadStudyModule();
  withMockWindow(
    {
      getItem: () => {
        throw new Error("storage blocked");
      },
      setItem: () => {
        throw new Error("storage blocked");
      },
    },
    (dispatched) => {
      assert.equal(readCursorTrailEnabled(), true);
      assert.equal(writeCursorTrailEnabled(false), false);
      assert.equal(dispatched.length, 1);
      assert.deepEqual(dispatched[0]?.detail, { enabled: false });
    },
  );
});

test("CursorTrailToggle SSR renders localized labels and switch state across vi/en/zh", async () => {
  const { CursorTrailToggle } = await loadStudyModule();
  const cases = [
    {
      locale: "vi" as const,
      label: "Hiệu ứng vệt sao con trỏ",
      state: "Đang bật",
    },
    {
      locale: "en" as const,
      label: "Star cursor trail",
      state: "On",
    },
    {
      locale: "zh" as const,
      label: "鼠标星光拖尾效果",
      state: "已开启",
    },
  ];
  for (const item of cases) {
    const html = renderToStaticMarkup(
      React.createElement(CursorTrailToggle, { locale: item.locale }),
    );
    assert.ok(html.includes(item.label), `Missing label for ${item.locale}`);
    assert.ok(html.includes(item.state), `Missing state label for ${item.locale}`);
    assert.ok(html.includes('role="switch"'));
    assert.ok(html.includes('aria-checked="true"'));
    assert.ok(html.includes('data-testid="settings-cursor-trail-toggle"'));
  }
});

test("cursor-trail defaults to ON even when prefers-reduced-motion is active and storage is unset", async () => {
  const { readCursorTrailEnabled } = await loadStudyModule();
  const prevWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const backing = new Map<string, string>();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (k: string) => backing.get(k) ?? null,
        setItem: (k: string, v: string) => {
          backing.set(k, v);
        },
      },
      matchMedia: () => ({
        matches: true,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
    },
  });
  try {
    assert.equal(readCursorTrailEnabled(), true);
    backing.set("polyglot.cursor-trail", "off");
    assert.equal(readCursorTrailEnabled(), false);
  } finally {
    if (prevWindow) {
      Object.defineProperty(globalThis, "window", prevWindow);
    } else {
      Reflect.deleteProperty(globalThis, "window");
    }
  }
});

test("LightPullCord SSR renders icon-only braided cord + tassel with localized labels across vi/en/zh", async () => {
  const { LightPullCord } = (await import(
    new URL("../apps/web/src/shell/LightPullCord.tsx", import.meta.url).href
  )) as {
    LightPullCord: React.ComponentType<{
      locale: "vi" | "en" | "zh";
      themeMode: "light" | "dark" | "system";
      onChangeTheme: (value: "light" | "dark" | "system") => void;
    }>;
  };
  const cases = [
    { locale: "vi" as const, themeMode: "dark" as const, label: "Kéo dây để bật chế độ sáng" },
    { locale: "en" as const, themeMode: "light" as const, label: "Pull cord to switch to dark mode" },
    { locale: "zh" as const, themeMode: "dark" as const, label: "拉动灯绳切换至浅色模式" },
  ];
  for (const item of cases) {
    const html = renderToStaticMarkup(
      React.createElement(LightPullCord, {
        locale: item.locale,
        themeMode: item.themeMode,
        onChangeTheme: () => {},
      }),
    );
    assert.ok(html.includes('data-testid="light-pull-cord"'));
    assert.ok(html.includes(`aria-label="${item.label}"`));
    assert.ok(html.includes(`title="${item.label}"`));
    assert.ok(html.includes('stroke-dasharray="3.2 2.4"'));
    assert.ok(!/#(?:F59E0B|D97706|FBBF24|FCD34D)/i.test(html));
    const visibleText = html.replace(/<[^>]+>/g, "").trim();
    assert.equal(visibleText, "");
  }
});

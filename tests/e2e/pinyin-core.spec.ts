import { test, expect } from "@playwright/test";

test.skip(
  ({ baseURL }) => baseURL !== "http://127.0.0.1:5192",
  "Run this isolated component fixture with tests/e2e/pinyin.config.ts",
);

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("assessment input keeps candidate controls but hides pronunciation teaching hints", async ({ page }) => {
  await page.getByLabel("Show teaching help").uncheck();
  const input = page.getByRole("textbox", { name: "Answer", exact: true });
  await input.pressSequentially("nihao");
  const candidate = page.getByRole("option", { name: /你好/ }).first();
  await expect(candidate.locator("small")).toHaveCount(1);
  await input.press("Space");
  await expect(input).toHaveValue("你好");
});

test("multiline Chinese writing preserves paragraphs, caret insertion and native line breaks", async ({ page }) => {
  await page.getByLabel("Enable multiline editor").check();
  const editor = page.locator("textarea[aria-label='Long answer']");
  await editor.pressSequentially("nihao");
  await expect(page.getByRole("option", { name: /你好/ }).first()).toBeVisible();
  await editor.press("Space");
  await expect(editor).toHaveValue("你好");
  await editor.press("Enter");
  await editor.pressSequentially("woshizhongguoren");
  await editor.press("Space");
  await expect(editor).toHaveValue("你好\n我是中国人");
  await editor.evaluate((node: HTMLTextAreaElement) => node.setSelectionRange(2, 2));
  await editor.pressSequentially("zhongguo");
  await editor.press("Space");
  await expect(editor).toHaveValue("你好中国\n我是中国人");
  await expect(page.getByLabel("Submissions")).toHaveText("0");
});

test("Pinyin converts a dictionary phrase with Space and Enter consumes only the selection", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.pressSequentially("nihao");
  await expect(
    page.getByRole("option", { name: /你好/ }).first(),
  ).toBeVisible();
  await input.press("Space");
  await expect(input).toHaveValue("你好");
  await input.pressSequentially("zhongguo");
  await input.press("Enter");
  await expect(input).toHaveValue("你好中国");
  await expect(page.getByLabel("Submissions")).toHaveText("0");
  await expect(page.getByLabel("Events")).toContainText("Enter consumed;");
  await input.press("Enter");
  await expect(page.getByLabel("Submissions")).toHaveText("1");
});

test("Pinyin ambiguous candidates support numbers, arrows and touch selection", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.fill("shi");
  await expect(page.getByRole("option")).toHaveCount(9);
  const first = await page
    .getByRole("option")
    .first()
    .getAttribute("data-hanzi");
  await page.getByRole("button", { name: "Next candidates" }).click();
  await expect(page.getByRole("option").first()).not.toHaveAttribute(
    "data-hanzi",
    first!,
  );
  await page.getByRole("button", { name: "Previous candidates" }).click();
  const second = await page
    .getByRole("option")
    .nth(1)
    .getAttribute("data-hanzi");
  await input.press("2");
  await expect(input).toHaveValue(second!);
  await input.fill("shi");
  await input.press("ArrowDown");
  await input.press("Enter");
  await expect(input).toHaveValue(second!);
  await input.fill("nihao");
  await page.getByRole("option", { name: /你好/ }).first().click();
  await expect(input).toHaveValue("你好");
});

test("Pinyin preserves surrounding text, supports paste/tones/apostrophes and inserts punctuation", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  for (const [pinyin, hanzi] of [
    ["ni hao", "你好"],
    ["nǐ hǎo", "你好"],
    ["ni3hao3", "你好"],
    ["xi'an", "西安"],
  ]) {
    await input.fill(pinyin!);
    await input.press("Space");
    await expect(input).toHaveValue(hanzi!);
  }
  for (const pinyin of ["lu:4", "lü4", "lv4", "lǜ"]) {
    await input.fill(pinyin);
    await page.getByRole("option", { name: /绿/ }).first().click();
    await expect(input).toHaveValue("绿");
  }
  await input.fill("你好世界");
  await input.evaluate((node: HTMLInputElement) =>
    node.setSelectionRange(2, 2),
  );
  await input.pressSequentially("zhongguo");
  await input.press("Space");
  await expect(input).toHaveValue("你好中国世界");
  await input.press("Comma");
  await expect(input).toHaveValue("你好中国，世界");
  await input.fill("nihao");
  await input.press("Period");
  await expect(input).toHaveValue("你好。");
});

test("native OS composition and disabled Pinyin keep ordinary editing and callbacks", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.dispatchEvent("compositionstart", { data: "n" });
  await input.fill("ni");
  await input.dispatchEvent("keydown", {
    key: " ",
    code: "Space",
    isComposing: true,
    keyCode: 229,
  });
  await expect(input).toHaveValue("ni");
  await expect(page.getByRole("option")).toHaveCount(0);
  await input.fill("你");
  await input.dispatchEvent("compositionend", { data: "你" });
  await expect(input).toHaveValue("你");
  await expect(page.getByLabel("Events")).toContainText("start;");
  await expect(page.getByLabel("Events")).toContainText("end;");
  await page.getByLabel("Enable Pinyin").uncheck();
  await input.fill("");
  await input.pressSequentially("hello world!");
  await expect(input).toHaveValue("hello world!");
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("mobile input events and candidate taps retain value without keyboard keydown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.focus();
  await page.keyboard.insertText("nihao");
  await expect(
    page.getByRole("option", { name: /你好/ }).first(),
  ).toBeVisible();
  await page.keyboard.insertText(" ");
  await expect(input).toHaveValue("你好");
  await page.keyboard.insertText(",");
  await expect(input).toHaveValue("你好，");
  await page.keyboard.insertText("jisuanji");
  await page
    .getByRole("option", { name: /计算机/ })
    .first()
    .click();
  await expect(input).toHaveValue("你好，计算机");
});

test("typed numeric tones coexist with numbered candidate shortcuts", async ({
  page,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.pressSequentially("ni");
  await page.getByRole("button", { name: "Type tone numbers 1–5" }).click();
  await input.pressSequentially("3hao3");
  await expect(input).toHaveValue("ni3hao3");
  await input.press("Space");
  await expect(input).toHaveValue("你好");
});

test("a failed dictionary load preserves a Space pressed while loading", async ({
  page,
}) => {
  await page.route("**/pinyin/lexicon.tsv", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    await route.fulfill({ status: 503, body: "unavailable" });
  });
  await page.reload();
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.pressSequentially("nihao");
  await input.press("Space");
  await expect(page.getByText(/Dictionary unavailable/)).toBeVisible();
  await expect(input).toHaveValue("nihao ");
  await expect(page.getByRole("option")).toHaveCount(0);
});

test("conversion works offline after the local dictionary has loaded", async ({
  page,
  context,
}) => {
  const input = page.getByRole("textbox", { name: "Answer" });
  await input.fill("nihao");
  await expect(
    page.getByRole("option", { name: /你好/ }).first(),
  ).toBeVisible();
  await context.setOffline(true);
  await input.press("Space");
  await expect(input).toHaveValue("你好");
  await input.pressSequentially("tushuguan");
  await input.press("Space");
  await expect(input).toHaveValue("你好图书馆");
});

import { test, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import pg from "pg";
import { translator } from "../../apps/web/src/i18n.js";

test.skip(!process.env.LEARNER_NATIVE_QA, "Requires the owned native QA stack");

async function promoteFreshQaUser(id: string, email: string) {
  const env = JSON.parse(
    (await readFile(".data/core-qa-env.json", "utf8")).replace(/^\uFEFF/, ""),
  );
  const url = new URL(env.IDENTITY_DATABASE_URL);
  if (
    url.hostname !== "127.0.0.1" ||
    url.port !== "5449" ||
    url.pathname !== "/coreqa_identity_6e5f768403" ||
    url.username !== "coreqa_identity_6e5f768403"
  )
    throw new Error("Not the owned QA Identity database");
  const db = new pg.Client({ connectionString: url.toString() });
  await db.connect();
  try {
    const changed = await db.query(
      "UPDATE users SET role='admin' WHERE id=$1 AND email=$2 AND role='learner' RETURNING id",
      [id, email],
    );
    expect(changed.rowCount).toBe(1);
    await db.query(
      "INSERT INTO account_audit(id,actor,target,action) VALUES($1,$2,$2,$3)",
      [randomUUID(), id, "native.qa.copy-audit-admin"],
    );
  } finally {
    await db.end();
  }
}

for (const locale of ["vi", "en", "zh"] as const) {
  test(`${locale}: ordinary learner screens and admin panels exclude implementation notices`, async ({
    page,
  }) => {
    const t = translator(locale);
    const email = `copy-audit-${randomUUID()}@example.invalid`;
    const headers = { origin: process.env.E2E_BASE_URL! };
    const register = await page.request.post("/api/v1/auth/register", {
      headers,
      data: {
        name: "Copy audit learner",
        email,
        password: "native-copy-audit-password",
        uiLocale: locale,
        dateOfBirth: "2000-01-01",
      },
    });
    expect(register.status()).toBe(201);
    const user = (await register.json()).data.user;
    expect(
      (
        await page.request.post("/api/v1/enrollments", {
          headers,
          data: { courseId: "en-a1", goals: ["reading"] },
        })
      ).status(),
    ).toBe(201);
    const issued = await page.request.post("/api/v1/placement", {
      headers,
      data: { courseId: "en-a1" },
    });
    expect(issued.status()).toBe(201);
    const attempt = (await issued.json()).data;
    expect(
      (
        await page.request.post(`/api/v1/attempts/${attempt.id}/submit`, {
          headers,
          data: { answers: {} },
        })
      ).status(),
    ).toBe(200);
    const history = await page.request.get("/api/v1/history");
    expect(history.status()).toBe(200);
    expect((await history.json()).data.length).toBeGreaterThan(0);
    await mkdir(".data/learner-experience/copy-audit", { recursive: true });
    const screens: { screen: string; text: string }[] = [];
    const issues: string[] = [];
    const prohibited =
      /FOUNDATION V1|Server time|Thời gian server|服务器时间|Changing your device clock|đổi đồng hồ máy|更改.*时钟|media and recording are not connected|chưa có dịch vụ video|尚未连接视频|recently saved items|50 mục lưu gần đây|最多50条最近保存|Submitted and self-reviewed practice has no proficiency score|Bài nộp và tự đánh giá không có điểm trình độ|已提交或自评练习没有能力分数|en-a1\s*·\s*placement/i;
    async function capture(screen: string) {
      await expect(
        page.locator("main").getByText(t("loading"), { exact: true }),
      ).toHaveCount(0);
      const text = await page.locator("body").innerText();
      screens.push({ screen, text });
      const match = text.match(prohibited);
      if (match) issues.push(`${screen}: ${match[0]}`);
      await page.screenshot({
        path: `.data/learner-experience/copy-audit/${locale}-${screen.replaceAll("/", "-")}.png`,
        animations: "disabled",
      });
    }
    for (const [route, title] of [
      ["home", t("welcome")],
      ["courses", t("courses")],
      ["practice", t("practice")],
      ["workshop", t("games")],
      ["library", t("library")],
      ["history", t("history")],
      ["rankings", t("ranking")],
      ["settings", t("settings")],
    ]) {
      await page.goto(`/#${route}`);
      await expect(page.locator("h1")).toHaveText(title!);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      if (route === "rankings") {
        const scope = {
          vi: "Xếp hạng bài thi kiến thức nền tảng",
          en: "Foundation quiz standings",
          zh: "基础测验排名",
        }[locale];
        await expect(page.locator(".page-heading")).toContainText(scope);
      }
      await capture(route!);
    }
    await page.goto("/#lesson/zh-1-01");
    await expect(page.locator(".reading-card .target-text")).toBeVisible();
    await capture("lesson/zh-1-01");
    await page.goto("/#courses/en-a1");
    await expect(page.locator(".lesson-row")).toHaveCount(12);
    await capture("courses/en-a1");
    await promoteFreshQaUser(user.id, email);
    const me = await page.request.get("/api/v1/me");
    expect((await me.json()).data.role).toBe("admin");
    await page.goto("/#admin");
    await page.reload();
    await expect(page.locator("h1")).toHaveText(t("admin"));
    for (const key of [
      "languages",
      "content",
      "moderation",
      "accounts",
    ] as const) {
      await page.getByRole("button", { name: t(key), exact: true }).click();
      await capture(`admin/${key}`);
    }
    expect(
      (
        await page.request.post("/api/v1/auth/logout", { headers, data: {} })
      ).status(),
    ).toBe(200);
    await page.goto("/#home");
    await page.reload();
    await expect(page.locator(".auth-panel")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const guestText = await page.locator("body").innerText();
    screens.push({ screen: "auth", text: guestText });
    const guestMatch = guestText.match(prohibited);
    if (guestMatch) issues.push(`auth: ${guestMatch[0]}`);
    await page.screenshot({
      path: `.data/learner-experience/copy-audit/${locale}-auth.png`,
      animations: "disabled",
    });
    await writeFile(
      `.data/learner-experience/copy-audit/${locale}.json`,
      JSON.stringify({ locale, screens, issues }, null, 2),
    );
    expect(issues).toEqual([]);
  });
}

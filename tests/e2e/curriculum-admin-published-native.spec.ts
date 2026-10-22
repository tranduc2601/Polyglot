import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { courses, lessons } from "../../apps/learning/content.js";

test.skip(
  !process.env.CORE_NATIVE_QA,
  "Requires the owned published native QA stack",
);
test.use({ trace: "off" });

test("owned administrator sees exact published canonical versions and learners cannot access release administration", async ({
  page,
  browser,
}) => {
  const pointer = JSON.parse(
    readFileSync(".data/task5-probes/p07-publication-admin.json", "utf8"),
  );
  const credential = readFileSync(pointer.credentialFile, "utf8");
  const email = credential.match(/^Email: (.+)$/m)?.[1];
  const password = credential.match(/^Password: (.+)$/m)?.[1];
  if (!email || !password)
    throw new Error("Owned QA administrator credential is unavailable");
  const headers = { origin: process.env.E2E_BASE_URL! };
  const login = await page.request.post("/api/v1/auth/login", {
    headers,
    data: { email, password },
  });
  expect(login.status()).toBe(200);
  const actor = (await login.json()).data.user;
  expect(actor.id).toBe(pointer.userId);
  expect(actor.role).toBe("admin");
  const outsider = await browser.newContext({
    baseURL: process.env.E2E_BASE_URL,
  });
  try {
    expect(
      (
        await outsider.request.get("/api/v1/admin/courses/en-a1/releases")
      ).status(),
    ).toBe(401);
    const registered = await outsider.request.post("/api/v1/auth/register", {
      headers,
      data: {
        name: "Curriculum permission learner",
        email: `curriculum-permission-${randomUUID()}@example.invalid`,
        password: "curriculum-permission-test-password",
        uiLocale: "en",
        dateOfBirth: "2000-01-01",
      },
    });
    expect(registered.status()).toBe(201);
    await page.goto("/#admin");
    await page
      .getByLabel("Ngôn ngữ giao diện", { exact: true })
      .selectOption("en");
    await page
      .getByRole("button", { name: "Curriculum releases", exact: true })
      .click();
    const panel = page.getByRole("region", {
      name: "Curriculum releases",
      exact: true,
    });
    for (const course of courses) {
      const path = `/api/v1/admin/courses/${course.id}/releases`;
      const before = await page.request.get(path);
      expect(before.status()).toBe(200);
      const released = (await before.json()).data;
      const current = released.releases.find(
        (entry: { id: string }) => entry.id === released.publishedReleaseId,
      );
      expect(released.headRevision).toBe(2);
      expect(current.requiredLessonIds).toHaveLength(20);
      expect(current.validationPolicy).toBe("curriculum-v1");
      expect((await outsider.request.get(path)).status()).toBe(403);
      await panel.getByLabel("Course", { exact: true }).selectOption(course.id);
      await expect(panel.locator(".curriculum-selection select")).toHaveCount(
        20,
      );
      await expect(panel.locator(".curriculum-selection legend")).toContainText(
        "20 required · 0 optional",
      );
      for (const lesson of lessons.filter(
        (entry) => entry.courseId === course.id,
      )) {
        await expect(
          panel.getByLabel(lesson.title.en!, { exact: true }),
        ).toHaveValue("required");
      }
      await expect(
        panel.getByLabel("Framework version", { exact: true }),
      ).toHaveValue(current.frameworkRef.version);
      await expect(
        panel.getByLabel("Blueprint reference", { exact: true }),
      ).toHaveValue(current.blueprintRef);
      await expect(
        panel
          .locator(".curriculum-release-history li")
          .filter({ hasText: "Current" }),
      ).toContainText("20 required · 0 optional");
      const after = await page.request.get(path);
      expect(after.status()).toBe(200);
      expect((await after.json()).data).toEqual(released);
    }
  } finally {
    await outsider.close();
    expect(
      (await page.request.post("/api/v1/auth/logout", { headers })).status(),
    ).toBe(200);
  }
});

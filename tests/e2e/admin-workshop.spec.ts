import { test, expect } from "@playwright/test";
import { loadEnvFile } from "node:process";
import { openDatabase } from "../../packages/runtime/database.js";
const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";

test.afterEach(async ({ page }) => {
  const response = await page.request.get("/api/v1/me").catch(() => null);
  if (!response?.ok()) return;
  const user = (await response.json()).data;
  if (
    user.role !== "admin" ||
    !/^admin-e2e-[0-9]+@example\.invalid$/.test(user.email)
  )
    return;
  loadEnvFile(".env");
  const url = new URL("postgresql://identity@127.0.0.1:5448/identity");
  url.password = process.env.LOCAL_DB_PASSWORD!;
  const db = await openDatabase({
    name: "e2e-admin-cleanup",
    postgresUrl: url.toString(),
  });
  try {
    await db.query(
      "UPDATE users SET role='learner' WHERE id=$1 AND email=$2 AND role='admin'",
      [user.id, user.email],
    );
  } finally {
    await db.close();
  }
});
test("real administrator authoring and learner drawing/library flows", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  const email = `admin-e2e-${Date.now()}@example.invalid`;
  const response = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      dateOfBirth: "2000-01-01",
      email,
      name: "Authoring test",
      password: "admin-e2e-password",
      uiLocale: "en",
    },
  });
  expect(response.status()).toBe(201);
  const id = (await response.json()).data.user.id;
  expect((await page.request.get("/api/v1/admin/accounts")).status()).toBe(403);
  loadEnvFile(".env");
  const url = new URL("postgresql://identity@127.0.0.1:5448/identity");
  url.password = process.env.LOCAL_DB_PASSWORD!;
  const db = await openDatabase({
    name: "e2e-admin",
    postgresUrl: url.toString(),
  });
  try {
    const changed = await db.query(
      "UPDATE users SET role='admin' WHERE id=$1 AND email=$2 AND role='learner' RETURNING id",
      [id, email],
    );
    expect(changed.rowCount).toBe(1);
  } finally {
    await db.close();
  }
  await page.reload();
  await page
    .getByRole("button", { name: "Administration", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Administration", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Curriculum management", exact: true })
    .click();
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await expect(
    page.getByLabel("Curriculum management (JSON import)").last(),
  ).toHaveValue(/"answer": "am"/);
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: email, exact: true }),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "docs/screenshots/admin-accounts.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Writing & games", exact: true })
    .click();
  const pad = page.getByRole("img", { name: "Write with mouse / touch" });
  const box = await pad.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(
    box!.x + box!.width * 0.52,
    box!.y + box!.height * 0.18,
  );
  await page.mouse.down();
  await page.mouse.move(
    box!.x + box!.width * 0.45,
    box!.y + box!.height * 0.45,
    { steps: 5 },
  );
  await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height * 0.8, {
    steps: 5,
  });
  await page.mouse.up();
  await expect(pad.locator(".user-stroke")).toHaveCount(1);
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  const vietnamesePad = page.getByRole("img", {
    name: "Viết bằng chuột / cảm ứng",
  });
  await expect(vietnamesePad).toBeVisible();
  await expect(vietnamesePad.locator(".user-stroke")).toHaveCount(1);
  await page.getByRole("button", { name: "So sánh nét", exact: true }).click();
  await expect(
    page.getByText(
      "Điểm ở đây đo độ gần với nét mẫu, không xác nhận nhận dạng chữ hay trình độ viết tay.",
      { exact: true },
    ),
  ).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "docs/screenshots/writing-workshop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Thư viện", exact: true }).click();
  await page.getByRole("button", { name: "Lưu", exact: true }).first().click();
  await expect(
    page.getByRole("button", { name: "Tải bản văn bản", exact: true }),
  ).toBeVisible();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Tải bản văn bản", exact: true })
    .click();
  expect((await download).suggestedFilename()).toMatch(/\.txt$/);
});

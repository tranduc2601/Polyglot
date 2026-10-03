import { test, expect } from "@playwright/test";
test("register, place, study, change UI language without losing draft, submit and inspect history", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  await page
    .getByRole("button", { name: "Tạo tài khoản", exact: true })
    .click();
  await page.getByLabel("Tên hiển thị").fill("Lan thử nghiệm");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`e2e-${Date.now()}@example.invalid`);
  await page
    .getByLabel("Mật khẩu", { exact: true })
    .fill("a-long-test-password");
  await page.getByLabel("Ngày sinh", { exact: true }).fill("2000-01-01");
  await page.getByRole("button", { name: "Đăng ký", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Một chút mỗi ngày." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Khóa học", exact: true }).click();
  await page
    .getByRole("button", { name: "Tiếng Anh mỗi ngày", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Đăng ký khóa học", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Kiểm tra đầu vào", exact: true })
    .click();
  await page
    .getByRole("group", { name: /I ___ a student/ })
    .getByRole("button", { name: "am", exact: true })
    .click();
  await page
    .getByRole("group", { name: /A person who studies/ })
    .getByRole("button", { name: "student", exact: true })
    .click();
  await page.getByLabel("Write: I / am / a / student").fill("I am a student");
  await page
    .getByRole("group", { name: /What is your ___/ })
    .getByRole("button", { name: "name", exact: true })
    .click();
  await page
    .getByRole("group", { name: /Nice to ___ you/ })
    .getByRole("button", { name: "meet", exact: true })
    .click();
  await page
    .getByLabel("Write your introduction using the name Lan.")
    .fill("My name is Lan");
  await expect(
    page.getByRole("button", { name: "Trợ giúp bài học", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Nộp bài", exact: true }).click();
  await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
  await page
    .getByRole("status")
    .getByRole("button", { name: "Về khóa học", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Một lời giới thiệu", exact: true })
    .click();
  await page.getByRole("button", { name: "Luyện tập", exact: true }).click();
  await page.getByLabel("Write: I / am / a / student").fill("I am a student");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  await expect(page.getByLabel("Write: I / am / a / student")).toHaveValue(
    "I am a student",
  );
  await page.getByRole("button", { name: "am", exact: true }).click();
  await page.getByRole("button", { name: "student", exact: true }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "History", exact: true }).click();
  await expect(
    page.getByText("A first introduction", { exact: true }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/learner-history.png",
    fullPage: true,
  });
});
test("mobile navigation and locale choices remain usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("zh");
  await expect(
    page.getByRole("button", { name: "创建账户", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "docs/screenshots/mobile-auth.png",
    fullPage: true,
  });
});

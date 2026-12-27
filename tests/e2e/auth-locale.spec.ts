import { test, expect, type Page } from "@playwright/test";
import { loadEnvFile } from "node:process";
import { openDatabase } from "../../packages/runtime/database.js";
import { createIdentityRepository } from "../../apps/identity/repository.js";

async function dismissGuidedTour(page: Page) {
  const tour = page.getByTestId("guided-tour-popover");
  try {
    await tour.waitFor({ state: "visible", timeout: 2500 });
  } catch {
    return;
  }
  for (let i = 0; i < 3 && (await tour.isVisible()); i++) {
    const closeBtn = tour.locator(".guided-tour-close");
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press("Escape");
    }
    await tour.waitFor({ state: "hidden", timeout: 3000 }).catch(() => {});
  }
}

async function openSettings(page: Page) {
  await dismissGuidedTour(page);
  await page.getByTestId("topbar-account-btn").click();
  await dismissGuidedTour(page);
}

async function acceptSignupLegalModal(page: Page) {
  const modal = page.getByTestId("auth-legal-modal");
  await expect(modal).toBeVisible();
  const body = page.getByTestId("auth-legal-modal-body");
  await body.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  const acceptBtn = page.getByTestId("auth-legal-modal-accept");
  await expect(acceptBtn).toBeEnabled();
  await acceptBtn.click();
}

async function signOut(page: Page, logoutLabel: string) {
  await dismissGuidedTour(page);
  const dock = page.getByTestId("basic-floating-dock");
  await dock.locator(".basic-dock-more-btn").click();
  const logoutBtn = page.getByTestId("dock-logout-trigger");
  await expect(logoutBtn).toHaveAttribute("aria-label", logoutLabel);
  await logoutBtn.click();
}

for (const copy of [
  {
    locale: "en",
    create: "Create account",
    register: "Register",
    name: "Display name",
    password: "Password",
    confirmPassword: "Confirm password",
    birth: "Date of birth",
    courses: "Courses",
    logout: "Sign out",
    invalidPassword: "Password must contain 10 to 256 characters.",
    invalidBirth: "Choose a valid date of birth, from 1900 through today.",
    duplicate: "This email address is already registered.",
  },
  {
    locale: "vi",
    create: "Tạo tài khoản",
    register: "Đăng ký",
    name: "Tên hiển thị",
    password: "Mật khẩu",
    confirmPassword: "Nhập lại mật khẩu",
    birth: "Ngày sinh",
    courses: "Khóa học",
    logout: "Đăng xuất",
    invalidPassword: "Mật khẩu phải có từ 10 đến 256 ký tự.",
    invalidBirth: "Hãy chọn ngày sinh hợp lệ, từ năm 1900 đến hôm nay.",
    duplicate: "Email này đã được đăng ký.",
  },
  {
    locale: "zh",
    create: "创建账户",
    register: "注册",
    name: "显示名称",
    password: "密码",
    confirmPassword: "确认密码",
    birth: "出生日期",
    courses: "课程",
    logout: "退出登录",
    invalidPassword: "密码须为10至256个字符。",
    invalidBirth: "请选择1900年至今天之间的有效出生日期。",
    duplicate: "此邮箱已被注册。",
  },
])
  test(`registration validation, duplicate email and self-declared age work in ${copy.locale}`, async ({
    page,
  }) => {
    const email = `localized-${copy.locale}-${Date.now()}@example.invalid`;
    await page.goto("/");
    await page.getByLabel("Ngôn ngữ giao diện").selectOption(copy.locale);
    await page.getByRole("tab", { name: copy.create, exact: true }).click();
    async function fill() {
      await page
        .getByLabel(copy.name, { exact: true })
        .fill("Localized learner");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page
        .getByLabel(copy.password, { exact: true })
        .fill("long-test-password");
      await page
        .getByLabel(copy.confirmPassword, { exact: true })
        .fill("long-test-password");
      await page.getByLabel(copy.birth, { exact: true }).fill("2012-01-01");
    }
    await fill();
    await page.getByLabel(copy.password, { exact: true }).fill("short");
    await page
      .getByRole("button", { name: copy.register, exact: true })
      .click();
    await expect(page.getByRole("alert")).toHaveText(copy.invalidPassword);
    await page
      .getByLabel(copy.password, { exact: true })
      .fill("long-test-password");
    await page
      .getByLabel(copy.confirmPassword, { exact: true })
      .fill("long-test-password");
    await page.getByLabel(copy.birth, { exact: true }).fill("2999-01-01");
    await page
      .getByRole("button", { name: copy.register, exact: true })
      .click();
    await expect(page.getByRole("alert")).toHaveText(copy.invalidBirth);
    await page.getByLabel(copy.birth, { exact: true }).fill("2012-01-01");
    await page
      .getByRole("button", { name: copy.register, exact: true })
      .click();
    await acceptSignupLegalModal(page);
    await expect(
      page
        .getByTestId("basic-floating-dock")
        .getByRole("button", { name: copy.courses, exact: true }),
    ).toBeVisible();
    const current = (await (await page.request.get("/api/v1/me")).json()).data;
    expect(current.dateOfBirth).toBe("2012-01-01");
    expect(current.ageAssurance).toBe("unverified");
    await signOut(page, copy.logout);
    await page.getByRole("tab", { name: copy.create, exact: true }).click();
    await fill();
    await page
      .getByRole("button", { name: copy.register, exact: true })
      .click();
    await acceptSignupLegalModal(page);
    await expect(page.getByRole("alert")).toHaveText(copy.duplicate);
  });

test("registration works at the numeric local address and preserves declared birth date after login", async ({
  page,
}) => {
  const base = new URL(process.env.E2E_BASE_URL ?? "http://localhost:5173");
  base.hostname = "127.0.0.1";
  await page.goto(base.origin);
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  await page
    .getByRole("tab", { name: "Create account", exact: true })
    .click();
  await page.getByLabel("Display name").fill("Browser signup");
  const email = `auth-browser-${Date.now()}@example.invalid`;
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-test-password");
  await page
    .getByLabel("Confirm password", { exact: true })
    .fill("browser-test-password");
  await page.getByLabel("Date of birth", { exact: true }).fill("2000-02-29");
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await acceptSignupLegalModal(page);
  await expect(
    page
      .getByTestId("basic-floating-dock")
      .getByRole("button", { name: "Courses", exact: true }),
  ).toBeVisible();
  expect(
    (await (await page.request.get(`${base.origin}/api/v1/me`)).json()).data
      .dateOfBirth,
  ).toBe("2000-02-29");
  await openSettings(page);
  await expect(page.getByLabel("Date of birth", { exact: true })).toHaveValue(
    "2000-02-29",
  );
  await signOut(page, "Sign out");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-test-password");
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .last()
    .click();
  await expect(
    page
      .getByTestId("basic-floating-dock")
      .getByRole("button", { name: "Courses", exact: true }),
  ).toBeVisible();
});

test("an existing account without a birth date can declare it in settings and keep it after reload", async ({
  page,
}) => {
  loadEnvFile(".env");
  const url = new URL(
    process.env.IDENTITY_DATABASE_URL ??
      "postgresql://identity@127.0.0.1:5448/identity",
  );
  if (!process.env.IDENTITY_DATABASE_URL)
    url.password = process.env.LOCAL_DB_PASSWORD!;
  const db = await openDatabase({
    name: "legacy-age",
    postgresUrl: url.toString(),
  });
  const email = `legacy-age-${Date.now()}@example.invalid`;
  try {
    await (
      await createIdentityRepository(db)
    ).register({
      name: "Existing learner",
      email,
      password: "legacy-test-password",
      uiLocale: "en",
    });
  } finally {
    await db.close();
  }
  await page.goto("/");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page
    .getByLabel("Password", { exact: true })
    .fill("legacy-test-password");
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .last()
    .click();
  await openSettings(page);
  await expect(
    page.getByLabel("Date of birth", { exact: true }),
  ).toBeEditable();
  await page.getByLabel("Date of birth", { exact: true }).fill("2001-04-03");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect
    .poll(
      async () =>
        (await (await page.request.get("/api/v1/me")).json()).data.dateOfBirth,
    )
    .toBe("2001-04-03");
  await page.reload();
  await expect(page.getByLabel("Date of birth", { exact: true })).toHaveValue(
    "2001-04-03",
  );
  expect(
    (await (await page.request.get("/api/v1/me")).json()).data.ageAssurance,
  ).toBe("unverified");
});

test("invalid lesson help uses UI locale instead of the browser's validation language", async ({
  page,
}) => {
  const origin = process.env.E2E_BASE_URL ?? "http://localhost:5173";
  const registered = await page.request.post("/api/v1/auth/register", {
    headers: { Origin: origin },
    data: {
      name: "Validation learner",
      email: `validation-${Date.now()}@example.invalid`,
      password: "validation-test-password",
      dateOfBirth: "2000-01-01",
      uiLocale: "en",
    },
  });
  expect(registered.status()).toBe(201);
  const enrolled = await page.request.post("/api/v1/enrollments", {
    headers: { Origin: origin },
    data: { courseId: "en-a0-survival", goals: [] },
  });
  expect(enrolled.status()).toBe(201);
  await page.goto("/#lesson/en-a0-01");
  await dismissGuidedTour(page);
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("zh");
  await page.getByRole("button", { name: "课程助手", exact: true }).click();
  await page
    .getByRole("dialog", { name: "课程助手", exact: true })
    .getByRole("button", { name: "提问", exact: true })
    .click();
  await expect(page.getByRole("alert")).toHaveText("请输入此字段。");
});

test("auth validation and server errors use the selected UI locale, including an existing error", async ({
  browser,
}) => {
  const context = await browser.newContext({ locale: "vi-VN" });
  const page = await context.newPage();
  await page.goto(process.env.E2E_BASE_URL ?? "http://localhost:5173");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .last()
    .click();
  await expect(page.getByRole("alert")).toHaveText(
    "Enter a valid email address.",
  );
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("zh");
  await expect(page.getByRole("alert")).toHaveText("请输入有效的邮箱地址。");
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("en");
  await page
    .getByLabel("Email", { exact: true })
    .fill(`missing-${Date.now()}@example.invalid`);
  await page
    .getByLabel("Password", { exact: true })
    .fill("wrong-test-password");
  await page
    .getByRole("button", { name: "Sign in", exact: true })
    .last()
    .click();
  await expect(page.getByRole("alert")).toHaveText(
    "Email or password is incorrect.",
  );
  await page.getByLabel("Ngôn ngữ giao diện").selectOption("vi");
  await expect(page.getByRole("alert")).toHaveText(
    "Email hoặc mật khẩu chưa đúng.",
  );
  await context.close();
});

import { chromium } from "@playwright/test";
import path from "node:path";
import fs from "node:fs";

const EVIDENCE_DIR = path.resolve("docs/frontend/evidence");

async function auditDock() {
  console.log("=== Auditing Liquid Glass Spatial Dock with Mock Authenticated Session ===");
  const browser = await chromium.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: true,
  });

  const page = await browser.newPage();
  await page.setViewportSize({ width: 1366, height: 768 });

  // Intercept /me to return authenticated user
  await page.route("**/me", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          id: "usr-admin-1",
          name: "Nguyễn Văn Admin",
          email: "admin@polyglot.test",
          role: "admin",
          uiLocale: "vi",
          themeMode: "dark",
          presentationMode: "cinematic",
          streak: 15,
          completed: 42,
          studySessions: 89,
        },
      }),
    });
  });

  await page.route("**/courses", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    });
  });

  await page.route("**/review", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [] }),
    });
  });

  await page.goto("http://localhost:5173/#home", { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);

  // In logged-in view: inspect .spatial-dock and .spatial-dock-glass
  const dockAnalysis = await page.evaluate(() => {
    const dock = document.querySelector(".spatial-dock");
    const glass = document.querySelector(".spatial-dock-glass");
    const buttons = Array.from(
      document.querySelectorAll(".spatial-dock-btn, .spatial-dock-brand, .spatial-dock-avatar")
    );

    const btnMetrics = buttons.map((b) => {
      const rect = b.getBoundingClientRect();
      const svg = b.querySelector("svg");
      const svgRect = svg ? svg.getBoundingClientRect() : null;
      // Calculate delta from button center to svg center
      const btnCenterX = rect.left + rect.width / 2;
      const btnCenterY = rect.top + rect.height / 2;
      const svgCenterX = svgRect ? svgRect.left + svgRect.width / 2 : btnCenterX;
      const svgCenterY = svgRect ? svgRect.top + svgRect.height / 2 : btnCenterY;
      const diffX = Math.abs(btnCenterX - svgCenterX);
      const diffY = Math.abs(btnCenterY - svgCenterY);
      return {
        tag: b.className,
        btnWidth: rect.width,
        btnHeight: rect.height,
        diffX: Number(diffX.toFixed(2)),
        diffY: Number(diffY.toFixed(2)),
        isCentered: diffX <= 0.5 && diffY <= 0.5,
      };
    });

    const style = glass ? window.getComputedStyle(glass) : null;

    return {
      dockExists: !!dock,
      glassBackdrop: style ? style.backdropFilter : null,
      boxShadow: style ? style.boxShadow : null,
      borderRadius: style ? style.borderRadius : null,
      buttonCount: buttons.length,
      buttons: btnMetrics,
      allButtonsCentered: btnMetrics.every((m) => m.isCentered),
    };
  });

  console.log("Dock Analysis:", JSON.stringify(dockAnalysis, null, 2));

  // Capture Screenshot of Logged-in Dashboard with Liquid Glass Dock
  const dockImgPath = path.join(EVIDENCE_DIR, "audit-liquid-glass-dock.png");
  await page.screenshot({ path: dockImgPath });

  // Test clicking 3D Studio button to verify NO COLLISION / NO BROKEN LAYERS
  console.log("Testing 3D Studio Button in Topbar / Dashboard...");
  const studioBtn = page.locator(".spatial-portal-hero-btn, .spatial-portal-btn");
  let modalOpenedCleanly = false;
  if (await studioBtn.count()) {
    await studioBtn.first().click();
    await page.waitForTimeout(800);
    modalOpenedCleanly = await page.evaluate(() => {
      const modal = document.querySelector(".spatial-modal-overlay");
      const bgCanvas = document.querySelector(".cinematic-scene-container");
      const isBgHidden = bgCanvas
        ? window.getComputedStyle(bgCanvas).visibility === "hidden" ||
          window.getComputedStyle(bgCanvas).opacity === "0"
        : true;
      return !!modal && isBgHidden;
    });
    await page.screenshot({ path: path.join(EVIDENCE_DIR, "audit-3d-studio-modal-active.png") });
  }

  await browser.close();

  const finalReport = {
    ...dockAnalysis,
    modalOpenedCleanly,
  };

  fs.writeFileSync(
    path.join(EVIDENCE_DIR, "dock-audit-report.json"),
    JSON.stringify(finalReport, null, 2),
    "utf8"
  );
  console.log("Dock and 3D Studio audit complete!");
}

auditDock().catch(console.error);

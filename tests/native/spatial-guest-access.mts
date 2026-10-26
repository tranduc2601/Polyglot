import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { localStorage.setItem('polyglot.presentation.active', 'cinematic'); localStorage.setItem('polyglot.presentation.guest', 'cinematic'); localStorage.setItem('polyglot.locale', 'vi'); });
  await page.route("**/api/v1/**", route => route.fulfill({ status: 401, json: { error: { code: "unauthorized", message: "Fixture" } } }));
  await page.goto("http://127.0.0.1:5188/?view=cinematic#home");
  const trigger = page.locator('.spatial-direct-deck .capsule-start-btn');
  try { await trigger.waitFor({ timeout: 12000 }); }
  catch (error) { console.log(JSON.stringify({ errors, body: await page.locator('body').innerText(), storage: await page.evaluate(() => ({ active: localStorage.getItem('polyglot.presentation.active'), guest: localStorage.getItem('polyglot.presentation.guest') })) })); throw error; }
  await trigger.click();
  const modal = page.getByRole('dialog', { name: 'Cổng thành viên Polyglot' });
  await modal.waitFor();
  assert.equal(await modal.evaluate(node => node.contains(document.activeElement)), true, 'auth modal receives focus');
  const close = modal.getByRole('button', { name: 'Đóng cửa sổ' });
  await close.focus(); await page.keyboard.press('Shift+Tab');
  assert.equal(await modal.evaluate(node => node.contains(document.activeElement)), true, 'backward tab remains inside dialog');
  await page.keyboard.press('Escape');
  await modal.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(node => node === document.activeElement), true, 'close restores direct-deck trigger focus');
  console.log('guest auth focus/trap/Escape/restore passed');
} finally { await browser.close(); }

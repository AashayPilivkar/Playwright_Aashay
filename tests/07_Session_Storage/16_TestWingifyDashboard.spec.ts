import { expect, test } from "@playwright/test";

test.use({
  storageState: "./user-session.json",
  screenshot: "on",
  launchOptions: { headless: false },
});

test("go directly to dashboard", async ({ page }) => {
  await page.goto("https://app.wingify.com/#/dashboard?accountId=1316820");
  await expect(page).toHaveURL(/dashboard/);
  console.log("Dashboard loaded - no login needed");
  await page.pause();
});

test("go directly to dashboard2 — Test2", async ({ page }) => {
    await page.goto("https://app.wingify.com/#/dashboard?accountId=1316820");
    await expect(page).toHaveURL(/dashboard/);
    console.log("Dashboard loaded — no login needed ✅");
    await page.waitForTimeout(3000);
});

test("go directly to dashboard3 — Test3", async ({ page }) => {
    await page.goto("https://app.wingify.com/#/dashboard?accountId=1316820");
    await expect(page).toHaveURL(/dashboard/);
    console.log("Dashboard loaded — no login needed ✅");
    await page.waitForTimeout(3000);
});
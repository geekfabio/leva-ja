import { test } from "@playwright/test";

test("debug splash", async ({ page }) => {
  page.on("console", (msg) => console.log(`[console:${msg.type()}] ${msg.text()}`));
  page.on("pageerror", (err) => console.log(`[pageerror] ${err.message}\n${err.stack ?? ""}`));
  await page.goto("/");
  await page.waitForTimeout(8000);
  console.log(`[url] ${page.url()}`);
  console.log(`[body] ${(await page.locator("body").innerText()).slice(0, 1000)}`);
});

import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/tmp/forgenmed-demo2";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
mkdirSync(OUT, { recursive: true });

const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`  📸 ${name}.png`);
};

async function ask(page, text) {
  const ta = page.locator("textarea");
  await ta.click();
  await ta.fill(text);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await page.locator("textarea:not([disabled])").waitFor({ timeout: 20000 });
  await page.waitForTimeout(200);
  console.log(`  🗣  "${text}"`);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const page = await context.newPage();

try {
  console.log("→ Cases library (8 cases)");
  await page.goto(`${BASE}/cases`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, "cases-library");

  console.log("→ Asthma case end-to-end");
  await page.goto(`${BASE}/cases/asthma-23f-ed`, { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await shot(page, "asthma-doornote");

  await page.getByRole("button", { name: /start station/i }).click();
  await page.waitForURL("**/run/**", { timeout: 30000 });
  await page.waitForSelector("textarea", { timeout: 20000 });
  await page.waitForTimeout(500);

  await ask(page, "Hi Mia, I'm Dr Lee. What's brought you in today?");
  await ask(page, "When did the breathing trouble start?");
  await ask(page, "How often are you using your blue puffer?");
  await ask(page, "Do you have a preventer inhaler, and how often do you use it?");
  await ask(page, "Have you been waking up at night short of breath?");
  await shot(page, "asthma-conversation");

  await page.getByRole("button", { name: /end station/i }).click();
  await page.waitForURL("**/attempts/**", { timeout: 45000 });
  await page.waitForSelector("text=/Coaching tips/i", { timeout: 30000 });
  await page.waitForTimeout(500);
  await shot(page, "asthma-scorecard");

  console.log("✅ Capture complete");
} catch (err) {
  console.error("✗ error:", err.message);
  await shot(page, "ERROR-state").catch(() => {});
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
  console.log(`Output in ${OUT}`);
}

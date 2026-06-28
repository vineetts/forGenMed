import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/tmp/forgenmed-demo";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
mkdirSync(OUT, { recursive: true });
mkdirSync(`${OUT}/video`, { recursive: true });

const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  console.log(`  📸 ${name}.png`);
};

// Type a question to the patient and wait for the streamed reply to finish.
async function ask(page, text) {
  const ta = page.locator('textarea');
  await ta.click();
  await ta.fill(text);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);                 // let streaming begin (textarea disables)
  await page.locator("textarea:not([disabled])").waitFor({ timeout: 20000 }); // re-enabled = done
  await page.waitForTimeout(250);
  console.log(`  🗣  "${text}"`);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  recordVideo: { dir: `${OUT}/video`, size: { width: 1440, height: 900 } },
  deviceScaleFactor: 2,
});
const page = await context.newPage();

try {
  console.log("→ Landing");
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await shot(page, "01-landing");

  console.log("→ Dashboard");
  await page.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await shot(page, "02-dashboard");

  console.log("→ Cases");
  await page.goto(`${BASE}/cases`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, "03-cases");

  console.log("→ Case detail (chest pain)");
  await page.goto(`${BASE}/cases/chest-pain-55m-ed`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await shot(page, "04-case-doornote");

  console.log("→ Start station");
  await page.getByRole("button", { name: /start station/i }).click();
  await page.waitForURL("**/run/**", { timeout: 30000 });
  await page.waitForSelector("textarea", { timeout: 20000 });
  await page.waitForTimeout(800);
  await shot(page, "05-station-start");

  console.log("→ Take a history");
  await ask(page, "Hi Mr Papadopoulos, I'm Dr Lee, one of the ED doctors. What's brought you in today?");
  await ask(page, "I'm sorry to hear that. Where exactly is the pain?");
  await ask(page, "And when did it start?");
  await ask(page, "Does the pain go anywhere else?");
  await ask(page, "Have you noticed any sweating, nausea or shortness of breath?");
  await shot(page, "06-conversation");
  await ask(page, "Does anything like this run in the family?");
  await ask(page, "What's worrying you most about this?");
  await shot(page, "07-conversation-more");

  console.log("→ End station → examiner");
  await page.getByRole("button", { name: /end station/i }).click();
  await page.waitForURL("**/attempts/**", { timeout: 45000 });
  await page.waitForSelector("text=/Coaching tips/i", { timeout: 30000 });
  await page.waitForTimeout(600);
  await shot(page, "08-scorecard-top");

  // Expand a couple of section accordions for the breakdown shot
  const sections = page.locator("button:has-text('HPC'), button:has-text('Red Flag'), button:has-text('Communication')");
  const n = Math.min(await sections.count(), 3);
  for (let i = 0; i < n; i++) { try { await sections.nth(i).click(); await page.waitForTimeout(200); } catch {} }
  await page.waitForTimeout(400);
  await shot(page, "09-scorecard-sections");

  console.log("✅ Walkthrough complete");
} catch (err) {
  console.error("✗ Walkthrough error:", err.message);
  await shot(page, "ERROR-state").catch(() => {});
  process.exitCode = 1;
} finally {
  await context.close(); // flush video
  await browser.close();
  console.log(`\nOutput in ${OUT}`);
}

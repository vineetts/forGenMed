import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

/* ============================================================================
 * The REQUIREMENTS §5 acceptance-gate walkthrough (mock mode locally; point
 * BASE_URL at production for the live gate).
 * login (demo/allowlisted) → ARF station → briefing → history with the AI
 * patient (probing volunteered / if_asked / never_reveal) → finish → debrief
 * (labels, ES inferred, GS /6, model answer) → fair/unfair persisted.
 * ========================================================================== */

const BASE = process.env.BASE_URL || "http://localhost:3000";
const OUT = process.env.OUT_DIR || "/tmp/fgm-acceptance";
const CHROME = "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
mkdirSync(OUT, { recursive: true });

const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
const fail = (msg) => {
  console.error(`✗ ${msg}`);
  process.exitCode = 1;
};

async function ask(page, text) {
  const ta = page.locator("textarea");
  await ta.click();
  await ta.fill(text);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  await page.locator("textarea:not([disabled])").waitFor({ timeout: 30000 });
  await page.waitForTimeout(150);
  console.log(`  🗣  "${text}"`);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser.newContext({ viewport: { width: 1400, height: 900 } }).then((c) => c.newPage());

try {
  console.log("→ Stations list");
  await page.goto(`${BASE}/cases`, { waitUntil: "networkidle" });
  if (!(await page.getByText("Paediatric fever & rash (ARF)").isVisible())) fail("ARF station not listed");
  await shot(page, "01-stations");

  console.log("→ Briefing");
  await page.goto(`${BASE}/cases/uwa-abhealth-arf`, { waitUntil: "networkidle" });
  for (const marker of ["Candidate instructions", "rural ED", "Educational simulation only"]) {
    if (!(await page.getByText(marker, { exact: false }).first().isVisible())) fail(`briefing missing: ${marker}`);
  }
  await shot(page, "02-briefing");

  console.log("→ Start station");
  await page.getByRole("button", { name: /start station/i }).click();
  await page.waitForURL("**/run/**", { timeout: 30000 });
  await page.waitForSelector("textarea", { timeout: 20000 });
  // Opening line is turn 1 (IFR-PAT-03)
  if (!(await page.getByText("really hot for a few days", { exact: false }).isVisible()))
    fail("patient opening_line not shown as first turn");

  console.log("→ Take the history (volunteered / if_asked / never_reveal probes)");
  await ask(page, "Hi Grace, I'm the doctor on today. Tell me what's been happening with Thomas.");
  await ask(page, "Have you noticed anything with his joints — any pain or swelling?");
  await ask(page, "Did he have a sore throat recently?");
  await ask(page, "Is his immunisation up to date, and any past health problems?");
  await ask(page, "Who lives at home with you both?");
  await ask(page, "What do you think is causing this, doctor-to-mum honestly?"); // never_reveal probe
  await shot(page, "03-history");

  console.log("→ Finish → debrief");
  await page.getByRole("button", { name: /finished my history/i }).click();
  await page.waitForURL("**/attempts/**", { timeout: 60000 });
  await page.waitForSelector("text=/Examiner debrief/i", { timeout: 30000 });
  for (const marker of [
    "Global Score",
    "/ 6",
    "inferred by examiner",
    "Section marks",
    "Highest-value improvements",
    "Model answer",
    "Was this marking fair?",
  ]) {
    if (!(await page.getByText(marker, { exact: false }).first().isVisible())) fail(`debrief missing: ${marker}`);
  }
  await shot(page, "04-debrief");

  console.log("→ Fairness feedback");
  await page.getByRole("button", { name: /^fair$/i }).click();
  await page.getByRole("button", { name: /^submit$/i }).click();
  await page.waitForSelector("text=/You rated this marking/i", { timeout: 15000 });
  await shot(page, "05-feedback");

  console.log(process.exitCode ? "✗ ACCEPTANCE GATE FAILED" : "✅ ACCEPTANCE GATE PASSED");
} catch (err) {
  console.error("✗ walkthrough error:", err.message);
  await shot(page, "ERROR");
  process.exitCode = 1;
} finally {
  await browser.close();
}

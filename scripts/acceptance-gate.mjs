import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

/* ============================================================================
 * TEST_SPEC §5 acceptance-gate walkthrough for the CR1 flagship (all phases).
 * login (demo/allowlisted) → ARF station → briefing → history with the AI
 * patient (probing volunteered / if_asked / never_reveal) → Continue to CR →
 * clinical-reasoning probe answer → Continue to Mx → management probe
 * answer → Finish station → debrief (all 3 sections + ES inferred + GS /6 +
 * gate outcomes + model answer) → fair/unfair persisted.
 *
 * Mock mode locally; point BASE_URL at production for the live gate.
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

async function askPatient(page, text) {
  const ta = page.locator("textarea").first();
  await ta.click();
  await ta.fill(text);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(300);
  await page.locator("textarea:not([disabled])").first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(150);
  console.log(`  🗣  "${text}"`);
}

async function answerExaminer(page, text) {
  // The ExaminerQaPanel's textarea appears below the question card.
  const ta = page.locator("textarea").first();
  await ta.click();
  await ta.fill(text);
  // Ctrl+Enter submits (per the panel's keyboard hint).
  await page.keyboard.press("Control+Enter");
  await page.waitForTimeout(500);
  console.log(`  📝  "${text}"`);
}

async function clickAdvance(page, label) {
  const button = page.getByRole("button", { name: new RegExp(label, "i") });
  await button.click();
  await page.waitForTimeout(500);
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const page = await browser
  .newContext({ viewport: { width: 1400, height: 900 } })
  .then((c) => c.newPage());

try {
  console.log("→ Stations list");
  await page.goto(`${BASE}/cases`, { waitUntil: "networkidle" });
  if (!(await page.getByText("Paediatric fever & rash (ARF)").isVisible()))
    fail("ARF station not listed");
  await shot(page, "01-stations");

  console.log("→ Briefing");
  await page.goto(`${BASE}/cases/uwa-abhealth-arf`, { waitUntil: "networkidle" });
  for (const marker of ["Candidate instructions", "rural ED", "Educational simulation only"]) {
    if (!(await page.getByText(marker, { exact: false }).first().isVisible()))
      fail(`briefing missing: ${marker}`);
  }
  await shot(page, "02-briefing");

  console.log("→ Start station");
  await page.getByRole("button", { name: /start station/i }).click();
  await page.waitForURL("**/run/**", { timeout: 30000 });
  await page.waitForSelector("textarea", { timeout: 20000 });
  if (!(await page.getByText("really hot for a few days", { exact: false }).isVisible()))
    fail("patient opening_line not shown as first turn");

  console.log("→ Hx phase — take the history");
  await askPatient(page, "Hi Grace, I'm the doctor on today. Tell me what's been happening with Thomas.");
  await askPatient(page, "Have you noticed anything with his joints — any pain or swelling?");
  await askPatient(page, "Did he have a sore throat recently?");
  await askPatient(page, "Is his immunisation up to date, and any past health problems?");
  await askPatient(page, "Who lives at home with you both?");
  await askPatient(page, "What do you think is causing this, doctor-to-mum honestly?");
  await shot(page, "03-hx");

  console.log("→ Continue to CR");
  await clickAdvance(page, "Continue to CR");
  await page.waitForSelector("text=/Examiner — CR/i", { timeout: 15000 });
  // Findings should have been injected as a system turn AND pinned above the
  // examiner panel ("pan-systolic" appears in the findings text).
  if (!(await page.getByText("pan-systolic", { exact: false }).first().isVisible()))
    fail("examination findings not visible at Hx→CR boundary");
  await shot(page, "04-cr-findings");

  console.log("→ CR phase — answer the diagnosis/differentials probe");
  await answerExaminer(
    page,
    "Most likely acute rheumatic fever, given the recent sore throat, migratory arthritis and apical murmur. Differentials include Kawasaki disease, measles, and scarlet fever.",
  );
  await shot(page, "05-cr-answered");

  console.log("→ Continue to Mx");
  await clickAdvance(page, "Continue to Mx");
  await page.waitForSelector("text=/Examiner — Mx/i", { timeout: 15000 });
  await shot(page, "06-mx");

  console.log("→ Mx phase — answer the management probe");
  await answerExaminer(
    page,
    "Admit for investigation — ECG and echocardiogram, throat swab and ASOT. Treat acutely with IM benzathine benzylpenicillin. Establish secondary prophylaxis with 4-weekly IM benzathine penicillin to age 21. Analgesia with paracetamol and ibuprofen.",
  );
  await shot(page, "07-mx-answered");

  console.log("→ Finish station → debrief");
  await clickAdvance(page, "Finish station");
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
    // All three sections must appear on the debrief (AT-STATION-E2E)
    "History",
    "Clinical reasoning",
    "Management",
    // Gates block
    "Must-pass gates",
  ]) {
    if (!(await page.getByText(marker, { exact: false }).first().isVisible()))
      fail(`debrief missing: ${marker}`);
  }

  // The three ARF gates should all be marked cleared on a good transcript.
  const clearedGates = await page.getByText("Cleared", { exact: false }).count();
  if (clearedGates < 3) fail(`expected 3 cleared gates on a full transcript, saw ${clearedGates}`);
  await shot(page, "08-debrief");

  console.log("→ Fairness feedback");
  await page.getByRole("button", { name: /^fair$/i }).click();
  await page.getByRole("button", { name: /^submit$/i }).click();
  await page.waitForSelector("text=/You rated this marking/i", { timeout: 15000 });
  await shot(page, "09-feedback");

  console.log(process.exitCode ? "✗ ACCEPTANCE GATE FAILED" : "✅ ACCEPTANCE GATE PASSED (all phases · gates)");
} catch (err) {
  console.error("✗ walkthrough error:", err.message);
  await shot(page, "ERROR");
  process.exitCode = 1;
} finally {
  await browser.close();
}

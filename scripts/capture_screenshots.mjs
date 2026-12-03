#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORTFOLIO_ROOT = path.resolve(__dirname, "..");
const SCREENSHOT_DIR = path.join(PORTFOLIO_ROOT, "public", "screenshots");

const TARGETS = [
  {
    app: "QuickSim",
    baseUrl: process.env.QUICKSIM_URL || "http://localhost:3000",
    pages: [
      { route: "/", file: "quicksim-command-center.png", title: "Command Center Geo Map" },
      { route: "/optimizer", file: "quicksim-optimizer.png", title: "MILP Optimizer" },
      { route: "/benchmarks", file: "quicksim-benchmarks.png", title: "Benchmarks & Calibration" },
    ],
  },
  {
    app: "SQLPilot",
    baseUrl: process.env.SQLPILOT_URL || "http://localhost:3001",
    pages: [
      { route: "/", file: "sqlpilot-copilot.png", title: "Analytics Copilot" },
      { route: "/security", file: "sqlpilot-security.png", title: "AST Security Sandbox" },
      { route: "/benchmarks", file: "sqlpilot-benchmarks.png", title: "Eval Scorecard" },
    ],
  },
];

async function isReachable(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    for (const channel of ["msedge", "chrome"]) {
      try {
        return await chromium.launch({ headless: true, channel });
      } catch {
        // try next browser channel
      }
    }
    throw new Error(
      "Could not launch Chromium, Edge, or Chrome via Playwright. Run 'npx playwright install chromium'."
    );
  }
}

async function main() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const manifest = {
    capturedAt: new Date().toISOString(),
    viewport: { width: 1440, height: 900 },
    items: [],
  };

  let browser = null;
  try {
    for (const target of TARGETS) {
      const up = await isReachable(target.baseUrl);
      if (!up) {
        console.log(`[capture] SKIP ${target.app} (${target.baseUrl} not reachable)`);
        for (const p of target.pages) {
          const outFile = path.join(SCREENSHOT_DIR, p.file);
          manifest.items.push({
            app: target.app,
            route: p.route,
            file: `/screenshots/${p.file}`,
            title: p.title,
            captured: fs.existsSync(outFile),
            status: fs.existsSync(outFile) ? "existing" : "missing",
          });
        }
        continue;
      }

      if (!browser) {
        browser = await launchBrowser();
      }
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: "dark",
      });
      const page = await context.newPage();

      for (const p of target.pages) {
        const url = `${target.baseUrl}${p.route}`;
        const outFile = path.join(SCREENSHOT_DIR, p.file);
        try {
          console.log(`[capture] Capturing ${target.app} ${url} -> ${p.file}`);
          await page.goto(url, { waitUntil: "networkidle", timeout: 25000 });
          await page.waitForTimeout(1500);

          if (target.app === "QuickSim" && p.route === "/optimizer") {
            const solveBtn = page.getByRole("button", { name: /Solve Rebalance/i });
            if (await solveBtn.isVisible().catch(() => false)) {
              await solveBtn.click();
              await page.waitForTimeout(3500);
            }
          }
          if (target.app === "SQLPilot" && p.route === "/security") {
            const inspectBtn = page.getByRole("button", { name: /Inspect SQL AST/i });
            if (await inspectBtn.isVisible().catch(() => false)) {
              await inspectBtn.click();
              await page.waitForTimeout(800);
            }
          }

          await page.screenshot({ path: outFile, fullPage: false });
          manifest.items.push({
            app: target.app,
            route: p.route,
            file: `/screenshots/${p.file}`,
            title: p.title,
            captured: true,
            status: "captured",
          });
        } catch (err) {
          console.warn(
            `[capture] Failed ${url}: ${err instanceof Error ? err.message : String(err)}`
          );
          manifest.items.push({
            app: target.app,
            route: p.route,
            file: `/screenshots/${p.file}`,
            title: p.title,
            captured: fs.existsSync(outFile),
            status: "failed",
          });
        }
      }
      await context.close();
    }
  } finally {
    if (browser) await browser.close();
  }

  const manifestPath = path.join(SCREENSHOT_DIR, "manifest.json");
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  const capturedCount = manifest.items.filter((i) => i.captured).length;
  const missing = manifest.items.filter((i) => !i.captured);
  console.log(
    `[capture] Manifest updated (${capturedCount}/${manifest.items.length} present).`
  );
  if (missing.length > 0) {
    console.log(
      `[capture] Missing screenshots: ${missing.map((m) => `${m.app}:${m.route}`).join(", ")}`
    );
  }
}

main().catch((err) => {
  console.error("[capture] Error:", err);
  process.exit(1);
});

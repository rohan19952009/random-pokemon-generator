import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";

const OUT_DIR = path.resolve("out");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".woff2": "font/woff2",
};

function startStaticServer() {
  const server = http.createServer((req, res) => {
    const cleanPath = (req.url || "/").split("?")[0].split("#")[0];
    let target = path.join(OUT_DIR, cleanPath === "/" ? "index.html" : cleanPath);
    if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      const asHtml = `${target}.html`;
      const asIndex = path.join(target, "index.html");
      if (fs.existsSync(asHtml)) target = asHtml;
      else if (fs.existsSync(asIndex)) target = asIndex;
      else {
        res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
        res.end(fs.readFileSync(path.join(OUT_DIR, "404.html")));
        return;
      }
    }
    const ext = path.extname(target);
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(fs.readFileSync(target));
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(server)));
}

const ROUTES_TO_AUDIT = [
  "/",
  "/nuzlocke-generator",
  "/legendary-pokemon-generator",
  "/starter-pokemon-generator",
  "/shiny-pokemon-generator",
  "/types/fire",
  "/types/electric",
  "/generations/gen-1-kanto",
  "/generations/gen-9-paldea",
  "/tools/type-weakness",
  "/tools/team-planner",
  "/tools/iv-calculator",
  "/tools/catch-rate",
  "/tools/shiny-odds",
  "/tools/fusion-generator",
  "/games/whos-that-pokemon",
  "/games/pokemon-wordle",
  "/pokemon",
  "/pokemon/pikachu/fusions",
  "/fusion/pikachu/charizard",
  "/about",
  "/credits",
  "/contact",
];

const VIEWPORTS = [320, 375, 768, 1440];

async function run() {
  const server = await startStaticServer();
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });

  const axeViolations = [];
  const overflowIssues = [];
  const runtimeErrors = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);

    await page.route("**/*", (routeReq) => {
      const url = routeReq.request().url();
      if (
        url.includes("googlesyndication.com") ||
        url.includes("googletagmanager.com") ||
        url.includes("google-analytics.com") ||
        url.includes("doubleclick.net") ||
        url.includes("fundingchoicesmessages.google.com")
      ) {
        return routeReq.abort();
      }
      return routeReq.continue();
    });

    page.on("pageerror", (err) => runtimeErrors.push(`pageerror: ${err.message}`));
    page.on("response", (res) => {
      if (res.status() >= 400 && !res.url().includes("not-a-real-type")) {
        runtimeErrors.push(`HTTP ${res.status()} on ${res.url()}`);
      }
    });
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        !msg.text().includes("ERR_FAILED") &&
        !msg.text().includes("net::") &&
        !msg.text().includes("404 (Not Found)")
      ) {
        runtimeErrors.push(`console.error: ${msg.text()}`);
      }
    });

    for (const route of ROUTES_TO_AUDIT) {
      console.log("[e2e-axe] Auditing:", route);
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded", timeout: 15000 });
      await page.waitForTimeout(250);

      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();

      if (results.violations.length > 0) {
        for (const v of results.violations) {
          axeViolations.push({
            route,
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.length,
            samples: v.nodes.slice(0, 3).map((n) => n.target.join(" ") + " -> " + (n.failureSummary || "").split("\n").slice(0, 2).join(" ")),
          });
        }
      }

      for (const w of VIEWPORTS) {
        await page.setViewportSize({ width: w, height: 812 });
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth > window.innerWidth
        );
        if (overflow) {
          overflowIssues.push(`${route} @ ${w}px`);
        }
      }
    }

    // Verify 404 edge case + hash deep-linking on /tools/fusion-generator#head=1008&body=6
    const badRes = await page.goto(`${baseUrl}/types/not-a-real-type`);
    if (badRes.status() !== 404) {
      runtimeErrors.push(`Expected 404 for /types/not-a-real-type, got ${badRes.status()}`);
    }

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${baseUrl}/tools/fusion-generator#head=1008&body=6`, {
      waitUntil: "domcontentloaded",
    });
    await page.waitForTimeout(400);
    const bodyText = await page.locator("h1, main").allTextContents();
    if (!bodyText.join(" ").includes("Miraidon")) {
      runtimeErrors.push("Hash deep-link #head=1008&body=6 did not hydrate Miraidon");
    }

    const report = `# Accessibility (WCAG 2.2 AA) & Responsive E2E Report\n\n- **Routes Audited:** ${ROUTES_TO_AUDIT.length}\n- **Viewports Checked per Route:** ${VIEWPORTS.join("px, ")}px\n- **WCAG 2.2 AA Axe Violations:** ${axeViolations.length}\n- **Horizontal Overflow Failures:** ${overflowIssues.length}\n- **Runtime/JS Errors:** ${runtimeErrors.length}\n\n${
      axeViolations.length > 0
        ? `## Axe Violations\n${axeViolations.map((v) => `- \`${v.route}\`: **${v.id}** (${v.impact}, ${v.nodes} nodes) — ${v.help}`).join("\n")}\n`
        : "## Result\n0 WCAG 2.2 AA violations across all tested routes.\n"
    }${
      overflowIssues.length > 0
        ? `\n## Overflow Issues\n${overflowIssues.map((o) => `- ${o}`).join("\n")}\n`
        : ""
    }${
      runtimeErrors.length > 0
        ? `\n## Runtime Errors\n${runtimeErrors.map((e) => `- ${e}`).join("\n")}\n`
        : ""
    }`;

    fs.writeFileSync(path.resolve("seo-audit/accessibility-contrast-report.md"), report, "utf8");
    console.log(
      `[e2e-axe-verify] routes=${ROUTES_TO_AUDIT.length} axeViolations=${axeViolations.length} overflow=${overflowIssues.length} runtimeErrors=${runtimeErrors.length}`
    );
    if (axeViolations.length > 0) console.log("AXE:", JSON.stringify(axeViolations, null, 2));
    if (overflowIssues.length > 0) console.log("OVERFLOW:", overflowIssues);
    if (runtimeErrors.length > 0) console.log("ERRORS:", runtimeErrors);

    if (axeViolations.length > 0 || overflowIssues.length > 0 || runtimeErrors.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
}

run();

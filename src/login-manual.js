const { chromium } = require("playwright");
const path = require("path");
const { config } = require("./config");

const SESSION_DIR = path.resolve(config.sessionDir);

async function manualLogin() {
  console.log("========================================");
  console.log("  Manual Login - Save Session");
  console.log("========================================\n");

  console.log("[INFO] This will open a browser for you to log in manually.");
  console.log("[INFO] After logging in, press Ctrl+C in this terminal to close.\n");
  console.log("[INFO] The session will be saved automatically.\n");

  const context = await chromium.launchPersistentContext(SESSION_DIR, {
    headless: false,
    viewport: { width: 1280, height: 800 },
    args: ["--disable-blink-features=AutomationControlled", "--no-sandbox"],
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    locale: "en-US",
    timezoneId: "America/New_York",
  });

  const page = context.pages()[0] || (await context.newPage());

  // Navigate to Facebook login
  await page.goto("https://www.facebook.com/login", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  console.log("[WAITING] Browser is open. Please log in manually in the browser window.");
  console.log("[WAITING] Once logged in, come back here and press Ctrl+C to save and exit.\n");

  // Keep the script alive
  await new Promise(() => {});
}

manualLogin().catch(console.error);

const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
const { config } = require("./config");

const SESSION_DIR = path.resolve(config.sessionDir);

async function launchBrowser() {
  const context = await chromium.launchPersistentContext(SESSION_DIR, {
    headless: false,
    viewport: { width: 1280, height: 800 },
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox",
    ],
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
    locale: "en-US",
    timezoneId: "America/New_York",
  });
  return context;
}

async function debugPage(page, label) {
  const url = page.url();
  const title = await page.title().catch(() => "");
  console.log(`[DEBUG ${label}] URL: ${url}`);
  console.log(`[DEBUG ${label}] Title: ${title}`);

  // Dump all input elements
  const inputs = await page.$$eval("input", (els) =>
    els.map((e) => ({
      name: e.name,
      type: e.type,
      id: e.id,
      placeholder: e.placeholder,
      visible: e.offsetParent !== null,
    }))
  );
  console.log(`[DEBUG ${label}] Inputs:`, JSON.stringify(inputs, null, 2));

  // Dump all buttons
  const buttons = await page.$$eval("button, input[type='submit']", (els) =>
    els.map((e) => ({
      tag: e.tagName,
      text: e.textContent?.trim().substring(0, 50),
      type: e.type,
      name: e.name,
      id: e.id,
      "data-testid": e.getAttribute("data-testid"),
    }))
  );
  console.log(`[DEBUG ${label}] Buttons:`, JSON.stringify(buttons, null, 2));

  // Take screenshot
  const ssPath = path.resolve(`storage/debug-${label}.png`);
  await page.screenshot({ path: ssPath, fullPage: false });
  console.log(`[DEBUG ${label}] Screenshot: ${ssPath}`);
}

async function isLoggedIn(page) {
  try {
    await page.goto("https://www.facebook.com/", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    await page.waitForTimeout(3000);

    const loginForm = await page.$('input[name="email"]');
    return !loginForm;
  } catch {
    return false;
  }
}

async function login(page) {
  console.log("[LOGIN] Navigating to Facebook...");
  await page.goto("https://www.facebook.com/login", {
    waitUntil: "networkidle",
    timeout: 30000,
  });
  await page.waitForTimeout(2000);

  await debugPage(page, "before-fill");

  // Find and fill email
  const emailInput = await page.$('input[name="email"], input[id="email"]');
  if (!emailInput) {
    throw new Error("Email input not found on page");
  }
  console.log("[LOGIN] Entering email...");
  await emailInput.click();
  await page.waitForTimeout(300);
  await emailInput.fill(config.fb.email);
  await page.waitForTimeout(humanDelay(500, 1200));

  // Find and fill password
  const passInput = await page.$('input[name="pass"], input[id="pass"], input[type="password"]');
  if (!passInput) {
    throw new Error("Password input not found on page");
  }
  console.log("[LOGIN] Entering password...");
  await passInput.click();
  await page.waitForTimeout(300);
  await passInput.fill(config.fb.password);
  await page.waitForTimeout(humanDelay(500, 1000));

  await debugPage(page, "after-fill");

  // Find and click login button
  console.log("[LOGIN] Looking for login button...");
  const loginSelectors = [
    'button[name="login"]',
    'button[type="submit"]',
    'input[type="submit"][name="login"]',
    '#loginbutton',
    '[data-testid="royal_login_button"]',
    'button span:has-text("Log In")',
    'button:has-text("Log In")',
    'div[role="button"]:has-text("Log In")',
  ];

  let clicked = false;
  for (const sel of loginSelectors) {
    try {
      const btn = await page.$(sel);
      if (btn) {
        const isVisible = await btn.isVisible();
        if (isVisible) {
          await btn.click();
          clicked = true;
          console.log(`[LOGIN] Clicked button: ${sel}`);
          break;
        }
      }
    } catch {}
  }

  if (!clicked) {
    console.log("[LOGIN] No visible button found, pressing Enter on password field...");
    await passInput.press("Enter");
  }

  // Wait for navigation
  console.log("[LOGIN] Waiting for navigation...");
  try {
    await page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 15000 });
  } catch {
    console.log("[LOGIN] Navigation timeout, continuing...");
  }
  await page.waitForTimeout(3000);

  await debugPage(page, "after-submit");

  // Handle cookie consent
  try {
    const cookieBtn = await page.$('[data-cookiebanner="accept_button"], button:has-text("Allow")');
    if (cookieBtn && await cookieBtn.isVisible()) {
      await cookieBtn.click();
      await page.waitForTimeout(1000);
    }
  } catch {}

  // Check current state
  const currentUrl = page.url();
  console.log(`[LOGIN] Current URL: ${currentUrl}`);

  if (currentUrl.includes("two_step") || currentUrl.includes("checkpoint")) {
    console.log("");
    console.log("=".repeat(60));
    console.log("  TWO-FACTOR AUTHENTICATION REQUIRED");
    console.log("  Please complete verification in the browser window.");
    console.log("  The script will wait up to 5 minutes.");
    console.log("=".repeat(60));
    console.log("");

    try {
      await page.waitForFunction(
        () => {
          const u = window.location.href;
          return (
            !u.includes("two_step") &&
            !u.includes("checkpoint") &&
            !u.includes("/login")
          );
        },
        { timeout: 300000 }
      );
      console.log("[LOGIN] Verification completed, continuing...");
    } catch {
      console.log("[LOGIN] Timed out waiting for 2FA verification");
      throw new Error("2FA verification timed out. Please try again.");
    }
    await page.waitForTimeout(5000);
  }

  // Final check
  console.log("[LOGIN] Verifying login status...");
  const loggedIn = await isLoggedIn(page);

  if (loggedIn) {
    console.log("[LOGIN] Login successful! Session saved to storage/session/");
    return true;
  }

  // One more retry
  console.log("[LOGIN] Final retry...");
  await page.waitForTimeout(5000);
  const retryOk = await isLoggedIn(page);
  if (retryOk) {
    console.log("[LOGIN] Login successful! Session saved.");
    return true;
  }

  await debugPage(page, "final-fail");
  throw new Error("Login failed. Check credentials or complete verification manually.");
}

function humanDelay(min = 300, max = 800) {
  return Math.floor(Math.random() * (max - min) + min);
}

module.exports = { launchBrowser, login, isLoggedIn, humanDelay };

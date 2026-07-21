const { config, validate } = require("./config");
const { launchBrowser, login, isLoggedIn } = require("./login");
const { startMonitoring } = require("./monitor");

async function main() {
  console.log("========================================");
  console.log("  Facebook Automation Prototype v1.0");
  console.log("========================================\n");

  try {
    validate();
    console.log("[CONFIG] Configuration loaded:");
    console.log(`  Group:   ${config.groupUrl}`);
    console.log(`  Keywords: ${config.keywords.join(", ")}`);
    console.log(`  Poll:    every ${config.pollInterval}s`);
    console.log(`  Comment: "${config.commentText.substring(0, 50)}..."\n`);

    console.log("[BROWSER] Launching browser...");
    const context = await launchBrowser();
    const pages = context.pages();
    const page = pages.length > 0 ? pages[0] : await context.newPage();

    // Check if already logged in from saved session
    console.log("[LOGIN] Checking saved session...");
    const loggedIn = await isLoggedIn(page);

    if (loggedIn) {
      console.log("[LOGIN] Session valid, skipping login\n");
    } else {
      console.log("[LOGIN] Session invalid, logging in...");
      await login(page);
      console.log("");
    }

    // Start monitoring
    await startMonitoring(page);

    // Handle graceful shutdown
    process.on("SIGINT", async () => {
      console.log("\n[SHUTDOWN] Closing browser...");
      await context.close();
      process.exit(0);
    });
  } catch (err) {
    console.error(`\n[FATAL] ${err.message}`);
    process.exit(1);
  }
}

main();

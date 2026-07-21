require("dotenv").config();

const config = {
  fb: {
    email: process.env.FB_EMAIL || "",
    password: process.env.FB_PASSWORD || "",
  },
  groupUrl: process.env.GROUP_URL || "",
  keywords: (process.env.KEYWORDS || "automation")
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean),
  commentText:
    process.env.COMMENT_TEXT ||
    "Thank you for your post! This is an automated prototype response.",
  pollInterval: parseInt(process.env.POLL_INTERVAL, 10) || 30,
  maxRetries: parseInt(process.env.MAX_RETRIES, 10) || 3,
  retryDelay: parseInt(process.env.RETRY_DELAY, 10) || 5,
  logFile: process.env.LOG_FILE || "storage/logs.json",
  sessionDir: "storage/session",
};

function validate() {
  const errors = [];
  if (!config.fb.email) errors.push("FB_EMAIL is required");
  if (!config.fb.password) errors.push("FB_PASSWORD is required");
  if (!config.groupUrl) errors.push("GROUP_URL is required");
  if (config.keywords.length === 0) errors.push("At least one keyword is required");
  if (errors.length > 0) {
    throw new Error(`Configuration errors:\n  - ${errors.join("\n  - ")}`);
  }
}

module.exports = { config, validate };

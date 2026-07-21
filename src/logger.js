const fs = require("fs");
const path = require("path");
const { config } = require("./config");

const logFilePath = path.resolve(config.logFile);

function ensureLogFile() {
  const dir = path.dirname(logFilePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(logFilePath)) {
    fs.writeFileSync(logFilePath, "[]", "utf-8");
  }
}

function readLogs() {
  ensureLogFile();
  try {
    const data = fs.readFileSync(logFilePath, "utf-8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}

function writeLogs(logs) {
  ensureLogFile();
  fs.writeFileSync(logFilePath, JSON.stringify(logs, null, 2), "utf-8");
}

function appendLog(entry) {
  const logs = readLogs();
  logs.push({
    timestamp: new Date().toISOString(),
    ...entry,
  });
  writeLogs(logs);
}

function getProcessedPostIds() {
  const logs = readLogs();
  return new Set(
    logs
      .filter((e) => e.action === "keyword_match" && e.status === "success")
      .map((e) => e.postId)
  );
}

module.exports = { appendLog, getProcessedPostIds, readLogs };

# Facebook Automation Prototype

Playwright-based prototype for monitoring Facebook groups, detecting keywords, and auto-commenting.

## Setup

1. Install Node.js >= 18
2. Install dependencies:
   ```bash
   npm install
   npx playwright install chromium
   ```
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   copy .env.example .env
   ```
4. Edit `.env` with your Facebook email, password, group URL, keywords, and comment text.

## Usage

```bash
npm start
```

On first run, a browser window opens and logs in manually. After that, sessions are saved in `storage/session/` so subsequent runs skip login.

## Project Structure

```
prototype/
├── src/
│   ├── index.js           # Main entry point
│   ├── config.js          # Environment config loader
│   ├── login.js           # Browser launch & Facebook login
│   ├── monitor.js         # Group post polling & detection
│   ├── keywordMatcher.js  # Keyword matching logic
│   ├── comment.js         # Auto-comment posting
│   └── logger.js          # Activity log (JSON file)
├── storage/
│   ├── session/           # Saved browser session
│   └── logs.json          # Activity log
├── .env.example
├── package.json
└── README.md
```

## Configuration (.env)

| Variable | Description | Default |
|---|---|---|
| `FB_EMAIL` | Facebook login email | required |
| `FB_PASSWORD` | Facebook login password | required |
| `GROUP_URL` | URL of target Facebook group | required |
| `KEYWORDS` | Comma-separated keywords to detect | `automation` |
| `COMMENT_TEXT` | Text to post as comment | predefined message |
| `POLL_INTERVAL` | Seconds between checks | `30` |
| `MAX_RETRIES` | Max retry attempts | `3` |
| `RETRY_DELAY` | Delay between retries (seconds) | `5` |

## Activity Log

All actions are logged to `storage/logs.json` with timestamp, group, post ID, matched keyword, action type, and status.

## Notes

- Uses persistent browser profile to maintain login sessions
- Human-like typing delays to reduce detection
- Processes only posts not previously commented on
- Graceful shutdown with Ctrl+C

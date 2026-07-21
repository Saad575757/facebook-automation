const { appendLog, getProcessedPostIds } = require("./logger");
const { matchKeywords } = require("./keywordMatcher");
const { postComment } = require("./comment");
const { humanDelay } = require("./login");
const { config } = require("./config");

const POLL_MS = config.pollInterval * 1000;

async function navigateToGroup(page) {
  console.log(`[MONITOR] Navigating to group: ${config.groupUrl}`);
  await page.goto(config.groupUrl, {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  await page.waitForTimeout(humanDelay(3000, 5000));
}

async function extractPosts(page) {
  const posts = await page.evaluate(() => {
    const results = [];
    // Facebook group posts are typically inside role="article" or specific containers
    const postElements = document.querySelectorAll(
      '[role="article"], div[data-ad-rendering-role="story_message"], div.userContentWrapper'
    );

    postElements.forEach((el) => {
      // Try to extract a unique identifier from the post
      const timeEl = el.querySelector("abbr, span.x4k7w5x");
      const timestamp = timeEl ? timeEl.getAttribute("title") || timeEl.textContent : "";
      const permalinkEl = el.querySelector('a[href*="/posts/"], a[href*="permalink"]');
      const postUrl = permalinkEl ? permalinkEl.href : "";
      const textContent = el.innerText || "";

      // Generate a pseudo-unique ID from URL or text hash
      let postId = postUrl;
      if (!postId) {
        // Fallback: use first 100 chars of content as ID
        postId = "text_" + textContent.substring(0, 100).replace(/\s+/g, "_");
      }

      results.push({ postId, text: textContent, timestamp, postUrl, element: true });
    });
    return results;
  });

  return posts;
}

async function findPostElements(page) {
  return await page.$$('[role="article"]');
}

async function processPost(page, postInfo, postElement, processedIds) {
  const matchedKeywords = matchKeywords(postInfo.text);

  if (matchedKeywords.length === 0) return false;
  if (processedIds.has(postInfo.postId)) return false;

  console.log(`[MONITOR] Keyword match found: [${matchedKeywords.join(", ")}]`);
  console.log(`[MONITOR] Post: ${postInfo.postUrl || postInfo.postId.substring(0, 80)}`);

  appendLog({
    groupName: config.groupUrl,
    postId: postInfo.postId,
    postUrl: postInfo.postUrl,
    matchedKeyword: matchedKeywords.join(", "),
    action: "keyword_match",
    status: "success",
    error: null,
  });

  // Post the comment
  const result = await postComment(page, postElement);

  appendLog({
    groupName: config.groupUrl,
    postId: postInfo.postId,
    postUrl: postInfo.postUrl,
    matchedKeyword: matchedKeywords.join(", "),
    action: "auto_comment",
    status: result.success ? "success" : "failed",
    error: result.error,
  });

  processedIds.add(postInfo.postId);
  return true;
}

async function pollOnce(page, processedIds) {
  console.log(`[MONITOR] Polling at ${new Date().toLocaleTimeString()}...`);

  try {
    await page.reload({ waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(humanDelay(3000, 5000));

    const postElements = await findPostElements(page);
    console.log(`[MONITOR] Found ${postElements.length} post elements`);

    const posts = [];
    for (const el of postElements) {
      const text = await el.innerText().catch(() => "");
      const timeEl = await el.$("abbr, span.x4k7w5x");
      const timestamp = timeEl
        ? (await timeEl.getAttribute("title")) || (await timeEl.textContent())
        : "";
      const linkEl = await el.$('a[href*="/posts/"], a[href*="permalink"]');
      const postUrl = linkEl ? await linkEl.getAttribute("href") : "";
      const fullUrl = postUrl && !postUrl.startsWith("http")
        ? `https://www.facebook.com${postUrl}`
        : postUrl;

      let postId = fullUrl;
      if (!postId) {
        postId = "text_" + text.substring(0, 100).replace(/\s+/g, "_");
      }

      posts.push({ postId, text, timestamp, postUrl: fullUrl, element: el });
    }

    let newMatches = 0;
    for (const post of posts) {
      const matched = await processPost(page, post, post.element, processedIds);
      if (matched) {
        newMatches++;
        // Wait between actions to appear human
        await page.waitForTimeout(humanDelay(2000, 4000));
      }
    }

    if (newMatches === 0) {
      console.log("[MONITOR] No new keyword matches this cycle");
    } else {
      console.log(`[MONITOR] Processed ${newMatches} new match(es)`);
    }
  } catch (err) {
    console.error(`[MONITOR] Poll error: ${err.message}`);
    appendLog({
      groupName: config.groupUrl,
      postId: null,
      postUrl: null,
      matchedKeyword: null,
      action: "poll",
      status: "failed",
      error: err.message,
    });
  }
}

async function startMonitoring(page) {
  const processedIds = getProcessedPostIds();
  console.log(`[MONITOR] Loaded ${processedIds.size} previously processed post(s)`);

  await navigateToGroup(page);

  console.log(`[MONITOR] Starting poll loop (interval: ${config.pollInterval}s)`);

  // Initial poll
  await pollOnce(page, processedIds);

  // Continuous polling
  setInterval(() => pollOnce(page, processedIds), POLL_MS);
}

module.exports = { startMonitoring };

const { config } = require("./config");
const { humanDelay } = require("./login");

async function postComment(page, postElement) {
  try {
    // Scroll the post into view
    await postElement.scrollIntoViewIfNeeded();
    await page.waitForTimeout(humanDelay(800, 1500));

    // Find and click the comment input area
    const commentBox = await postElement.$(
      '[aria-label="Write a comment"], [aria-label*="comment"], [contenteditable="true"][role="textbox"]'
    );
    if (!commentBox) {
      throw new Error("Comment input not found");
    }

    await commentBox.click();
    await page.waitForTimeout(humanDelay(500, 1000));

    // Type the comment with human-like delays
    await page.keyboard.type(config.commentText, {
      delay: humanDelay(30, 80),
    });
    await page.waitForTimeout(humanDelay(500, 1200));

    // Press Enter to submit
    await page.keyboard.press("Enter");
    await page.waitForTimeout(humanDelay(2000, 4000));

    console.log("[COMMENT] Comment posted successfully");
    return { success: true, error: null };
  } catch (err) {
    console.error("[COMMENT] Failed to post comment:", err.message);
    return { success: false, error: err.message };
  }
}

module.exports = { postComment };

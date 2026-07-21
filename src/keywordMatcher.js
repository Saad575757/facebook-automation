const { config } = require("./config");

function matchKeywords(text) {
  if (!text) return [];
  const lowerText = text.toLowerCase();
  return config.keywords.filter((kw) => lowerText.includes(kw));
}

function hasKeywordMatch(text) {
  return matchKeywords(text).length > 0;
}

module.exports = { matchKeywords, hasKeywordMatch };

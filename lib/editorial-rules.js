// Shared exclusion rules for Orion's editorial gate.
// Plain CommonJS so BOTH the website (lib/editorial.ts) and the GitHub Actions pipeline
// (scripts/space-digest.js) use exactly the same rules. Edit rules here only.

const DENY_TITLE = [
  // Rocket launches and launch operations
  /\b(launch(es|ed|ing)?|lift-?off|rockets?|falcon\s?(9|heavy)|starship|starlink|boosters?|ariane|vulcan|atlas v|new glenn|new shepard|electron rocket|soyuz|long march|chang zheng|h3 rocket|pslv|gslv|lvm3|static fire|scrubs?|rideshare|payloads?|launch pad|launch window|countdown|reentry|re-entry|splashdown|docking|undocking)\b/i,
  // Crewed-flight and station operations (not astronomy)
  /\b(astronauts?|cosmonauts?|taikonauts?|crew-?\d+|spacewalks?|space station|\bISS\b|tiangong|cygnus|dragon cargo|progress ms|crs-?\d+|starliner|spacesuits?)\b/i,
  // Programme hardware and politics
  /\b(artemis|\bSLS\b|orion spacecraft|lunar lander|moon base|nasa budget|budget|appropriations|congress|senate|lawmakers|administrator|workforce|layoffs?|shutdown|policy|regulat\w*|\bFAA\b|\bFCC\b|licen[sc]e|lawsuit|court)\b/i,
  // Business
  /\b(funding|raises? (\$|funding|capital|money)|raised \$|valuation|invest(or|ors|ment|ments)|\bIPO\b|acquisitions?|acquires?|acquired|merger (agreement|with|between)|merges? with|to merge with|partnerships?|partners? with|contracts?|awarded|awards? contract|\bCEO\b|appoints?|appointed|hires?|revenue|stock price|startups?|series [a-d]\b|billion-dollar|million-dollar|bankrupt\w*|spinoff|spin-off)\b/i,
  // Infrastructure and manufacturing
  /\b(satellite internet|broadband|megaconstellations?|constellation of satellites|manufactur\w*|factory|production line|supply chain|spaceport|headquarters|ground station|deploy(s|ed|ment)? satellites?|satellites? deployed)\b/i,
  // APOD posts are shown in the dedicated Picture of the Day section, not as news
  /^\s*APOD\s*:/i,
  // Non-articles
  /\b(podcasts?|webinars?|sponsored|newsletters?|giveaway|job opening|hiring)\b/i,
  // Event notices (seminars, talks, calls for proposals), not news
  /\b(seminars?|colloqui(um|a)|symposi(um|a)|workshops?|lecture series|town halls?|call for (proposals|papers|abstracts|nominations))\b/i,
];

const DENY_ANYWHERE = [
  /\b(venture capital|series [a-d] funding|raised \$|raises \$|stock price|market cap|quarterly (results|earnings))\b/i,
  /\b(satellite internet|broadband constellation)\b/i,
];

const CLICKBAIT = [
  /you won'?t believe/i,
  /\bshocking\b/i,
  /mind-?blowing/i,
  /will blow your mind/i,
  /here'?s why/i,
  /what happens next/i,
  /\b(doomsday|nibiru|end of the world|apocalypse)\b/i,
  /\b(ufo|ufos|uap)\b/i,
  /\baliens? (found|spotted|confirmed|caught)\b/i,
  /!{2,}/,
];

module.exports = { DENY_TITLE, DENY_ANYWHERE, CLICKBAIT };

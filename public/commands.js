// Browser actions are deliberately limited to known public destinations.
// A website cannot start a desktop browser or execute commands on a visitor's PC.
const destinations = Object.freeze({
  amazon: { label: 'Amazon', url: 'https://www.amazon.in/' },
  flipkart: { label: 'Flipkart', url: 'https://www.flipkart.com/' },
  maps: { label: 'Google Maps', url: 'https://www.google.com/maps/' },
  google: { label: 'Google', url: 'https://www.google.com/' },
  bing: { label: 'Bing', url: 'https://www.bing.com/' },
  youtube: { label: 'YouTube', url: 'https://www.youtube.com/' },
  github: { label: 'GitHub', url: 'https://github.com/' },
  wikipedia: { label: 'Wikipedia', url: 'https://www.wikipedia.org/' }
});
const searchDestinations = Object.freeze({
  youtube: { label: 'YouTube', url: 'https://www.youtube.com/results?search_query=' },
  google: { label: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { label: 'Bing', url: 'https://www.bing.com/search?q=' },
  amazon: { label: 'Amazon', url: 'https://www.amazon.in/s?k=' },
  flipkart: { label: 'Flipkart', url: 'https://www.flipkart.com/search?q=' },
  wikipedia: { label: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=' },
  maps: { label: 'Google Maps', url: 'https://www.google.com/maps/search/?api=1&query=' }
});

const browsers = /\b(?:google\s+chrome|chrome|microsoft\s+edge|edge|firefox|opera)\b/i;
const COMMAND_LIMIT = 3;
const USAGE_KEY = 'thinkbro-browser-command-usage-v1';

function localDay(now) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

export function getCommandQuota(storage, now = new Date()) {
  try {
    storage ||= globalThis.localStorage;
    const day = localDay(now);
    const record = JSON.parse(storage.getItem(USAGE_KEY) || 'null');
    const used = record?.day === day && Number.isInteger(record.used) ? Math.max(0, record.used) : 0;
    return { available: true, day, used, remaining: Math.max(0, COMMAND_LIMIT - used), limit: COMMAND_LIMIT };
  } catch {
    return { available: false, used: 0, remaining: 0, limit: COMMAND_LIMIT };
  }
}

export function recordCommandUse(storage, now = new Date()) {
  try { storage ||= globalThis.localStorage; } catch { return false; }
  const quota = getCommandQuota(storage, now);
  if (!quota.available || quota.remaining === 0) return false;
  try {
    storage.setItem(USAGE_KEY, JSON.stringify({ day: quota.day, used: quota.used + 1 }));
    return true;
  } catch { return false; }
}

function findDestination(input) {
  const normalized = input.toLowerCase().replace(/^the\s+/, '').replace(/\s+(?:website|site|page)$/, '').trim();
  if (normalized === 'google maps' || normalized === 'map') return 'maps';
  if (normalized === 'amazon india') return 'amazon';
  return Object.hasOwn(destinations, normalized) ? normalized : null;
}

export function parseCommand(input) {
  const raw = String(input || '').trim().replace(/[.!?]+$/, '');
  const directSearch = raw.match(/^(?:please\s+)?(?:search|open)\s+(youtube|google|bing|amazon|flipkart|wikipedia|maps)\s+(?:for|and\s+search(?:\s+for)?)\s+(.+)$/i);
  const reverseSearch = raw.match(/^(?:please\s+)?search\s+for\s+(.+)\s+on\s+(youtube|google|bing|amazon|flipkart|wikipedia|maps)$/i);
  if (directSearch || reverseSearch) {
    const site = (directSearch?.[1] || reverseSearch[2]).toLowerCase();
    const query = (directSearch?.[2] || reverseSearch[1]).trim();
    if (query.length >= 2 && query.length <= 120) {
      const target = searchDestinations[site];
      return { kind: 'site', label: `${target.label} search`, url: target.url + encodeURIComponent(query), requestedBrowser: '' };
    }
  }
  const instruction = raw.match(/^(?:please\s+)?(?:open|launch|visit|go to|take me to|show me)\s+(.+)$/i);
  if (!instruction) return null;
  const requestedBrowser = instruction[1].match(/\s+in\s+(google\s+chrome|chrome|microsoft\s+edge|edge|firefox|opera)$/i)?.[1] || '';
  const target = requestedBrowser ? instruction[1].slice(0, -requestedBrowser.length - 4).trim() : instruction[1].trim();
  if (browsers.test(target) && !findDestination(target)) {
    return { kind: 'browser', message: 'A website cannot start a desktop browser. Open ThinkBro in Chrome or Edge yourself, then I can open a supported site in that browser.' };
  }
  const mapSearch = target.match(/^(?:google\s+)?maps?\s+(?:for|to|of)\s+(.{2,120})$/i);
  if (mapSearch) {
    return { kind: 'site', label: 'Google Maps', url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapSearch[1])}`, requestedBrowser };
  }
  const key = findDestination(target);
  if (!key) return { kind: 'unknown', message: 'I can open Amazon, Flipkart, Google Maps, Google, Bing, YouTube, GitHub, or Wikipedia. Try “open Maps” or “open Amazon in Chrome”.' };
  return { kind: 'site', ...destinations[key], requestedBrowser };
}

export function openCommand(command, open = (url) => window.open(url, '_blank')) {
  if (command?.kind !== 'site') return false;
  const tab = open(command.url);
  if (tab && typeof tab === 'object') {
    try { tab.opener = null; } catch { /* Cross-origin tabs may block this assignment. */ }
  }
  return !!tab;
}

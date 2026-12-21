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

const browsers = /\b(?:google\s+chrome|chrome|microsoft\s+edge|edge|firefox|opera)\b/i;

function findDestination(input) {
  const normalized = input.toLowerCase().replace(/^the\s+/, '').replace(/\s+(?:website|site|page)$/, '').trim();
  if (normalized === 'google maps' || normalized === 'map') return 'maps';
  if (normalized === 'amazon india') return 'amazon';
  return Object.hasOwn(destinations, normalized) ? normalized : null;
}

export function parseCommand(input) {
  const raw = String(input || '').trim().replace(/[.!?]+$/, '');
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

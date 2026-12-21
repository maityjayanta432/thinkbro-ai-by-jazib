const MODEL_BASE = '/models/qwen-coder-streamed/resolve/main/';
const REMOTE_BASE = 'https://huggingface.co/mlc-ai/Qwen2.5-Coder-0.5B-Instruct-q4f32_1-MLC/resolve/main/';
const SHARD_SIZES = [68067328, 33234176, 33505280, 33053696, 33020928, 29211648, 33297408, 14605824];
const CHUNK_SIZE = 2_000_000;
const TOTAL_RANGES = SHARD_SIZES.reduce((count, bytes) => count + Math.ceil(bytes / CHUNK_SIZE), 0);
const fetchedRanges = new Set();
let activeRanges = 0;
const queuedRanges = [];
async function withNetworkSlot(work) {
  if (activeRanges >= 6) await new Promise(resolve => queuedRanges.push(resolve));
  activeRanges++;
  try { return await work(); }
  finally { activeRanges--; queuedRanges.shift()?.(); }
}
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => { if (event.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(MODEL_BASE)) return;
  event.respondWith((async () => {
    const file = url.pathname.slice(MODEL_BASE.length);
    const match = /^params_shard_(\d+)\.bin$/.exec(file);
    if (!match) return fetch(REMOTE_BASE + file);
    const size = SHARD_SIZES[Number(match[1])];
    if (!size) return new Response('Missing model shard', { status: 404 });
    const ranges = [];
    for (let start = 0; start < size; start += CHUNK_SIZE) {
      const end = Math.min(start + CHUNK_SIZE, size) - 1;
      ranges.push([start, end]);
    }
    const buffers = await Promise.all(ranges.map(([start, end]) => withNetworkSlot(async () => {
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          const response = await fetch(REMOTE_BASE + file, {
            headers: { Range: `bytes=${start}-${end}` },
            signal: AbortSignal.timeout(120000)
          });
          if (response.status !== 206) throw new Error(`HTTP ${response.status}`);
          const data = await response.arrayBuffer();
          if (data.byteLength !== end - start + 1) throw new Error('Incomplete model range');
          fetchedRanges.add(`${match[1]}:${start}`);
          const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          for (const window of windows) window.postMessage({ type: 'thinkbro-model-range', done: fetchedRanges.size, total: TOTAL_RANGES });
          return data;
        } catch (error) {
          if (attempt === 3) throw error;
          await new Promise(resolve => setTimeout(resolve, 800 * (attempt + 1)));
        }
      }
    })));
    return new Response(new Blob(buffers, { type: 'application/octet-stream' }), { headers: { 'Content-Type': 'application/octet-stream' } });
  })().catch(error => new Response(`Model stream failed: ${String(error)}`, { status: 502 })));
});

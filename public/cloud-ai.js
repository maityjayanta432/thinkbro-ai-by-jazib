// Optional cloud inference. The visitor authorizes Puter; no owner API key is embedded.
let sdkPromise;

function loadPuter() {
  if (globalThis.puter?.ai?.chat) return Promise.resolve(globalThis.puter);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://js.puter.com/v2/';
    script.async = true;
    const timeout = setTimeout(() => reject(new Error('Cloud AI library did not load.')), 15000);
    script.onload = () => { clearTimeout(timeout); globalThis.puter?.ai?.chat ? resolve(globalThis.puter) : reject(new Error('Cloud AI is unavailable.')); };
    script.onerror = () => { clearTimeout(timeout); reject(new Error('Cloud AI library could not load.')); };
    document.head.append(script);
  }).catch(error => { sdkPromise = null; throw error; });
  return sdkPromise;
}

export function cloudSignedIn() { return !!globalThis.puter?.auth?.isSignedIn?.(); }

export function freeModelChoices(models, task = 'chat') {
  const ranked = (Array.isArray(models) ? models : []).flatMap(model => {
    const id = String(model?.id || '');
    const puterId = String(model?.puterId || '');
    const input = Number(model?.costs?.[model?.input_cost_key]);
    const output = Number(model?.costs?.[model?.output_cost_key]);
    const explicitlyFree = id.endsWith(':free') || puterId.endsWith(':free');
    const zeroCost = Number.isFinite(input) && Number.isFinite(output) && input === 0 && output === 0;
    if (!explicitlyFree && !zeroCost) return [];
    if (model?.modalities?.output && !model.modalities.output.includes('text')) return [];
    const name = puterId || id;
    const score = /gemma-4-31b/i.test(name) ? 100 : /gemma-4-26b/i.test(name) ? 90 : /qwen/i.test(name) ? (task === 'code' ? 85 : 75) : /deepseek|gpt-oss/i.test(name) ? 65 : 40;
    return [{ id: name, score }];
  }).sort((a, b) => b.score - a.score);
  return [...new Set(ranked.map(item => item.id))].slice(0, 3);
}

export async function cloudGenerate(messages, { task = 'chat', maxTokens = 350, onDelta = () => {}, onStage = () => {}, signal } = {}) {
  onStage('Connecting to free cloud AI');
  const puter = await loadPuter();
  const catalog = await puter.ai.listModels();
  const choices = freeModelChoices(catalog, task);
  if (!choices.length) throw new Error('No zero-cost cloud model is available right now.');
  let lastError;
  for (const choice of choices) {
    if (signal?.aborted) throw new DOMException('Stopped by you', 'AbortError');
    onStage(`Connecting to ${choice.split('/').pop()} · Puter sign-in may appear`);
    let answer = '';
    try {
      const stream = await puter.ai.chat(messages, { model: choice, stream: true, normalize: true, fallback: false, max_tokens: maxTokens, signal });
      for await (const chunk of stream) {
        if (chunk.type === 'error') throw new Error(chunk.message || 'Cloud model failed.');
        if (chunk.type === 'text' && chunk.text) { answer += chunk.text; onDelta(answer); }
      }
      if (!answer.trim()) throw new Error('Cloud model returned no text.');
      return { answer: answer.trim(), model: choice };
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error;
      if (answer.trim()) throw new Error(`Cloud reply stopped after partial text: ${error?.message || error}`);
      lastError = error;
    }
  }
  throw lastError || new Error('Free cloud models are unavailable.');
}

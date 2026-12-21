import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../public/cloud-ai.js', import.meta.url), 'utf8');
const { freeModelChoices, cloudGenerate, cloudSignedIn } = await import(`data:text/javascript,${encodeURIComponent(source)}`);

test('checks whether a visitor already authorized cloud AI', () => {
  delete globalThis.puter;
  assert.equal(cloudSignedIn(), false);
  globalThis.puter = { auth: { isSignedIn: () => true } };
  assert.equal(cloudSignedIn(), true);
});

test('selects only catalog models marked free, preferring Gemma', () => {
  const models = [
    { id: 'paid-big', costs: { input: 0.2, output: 0.4 }, input_cost_key: 'input', output_cost_key: 'output' },
    { id: 'qwen-small:free' },
    { id: 'gemma-4-31b-it:free' },
    { id: 'zero-cost', costs: { input: 0, output: 0 }, input_cost_key: 'input', output_cost_key: 'output' }
  ];
  assert.deepEqual(freeModelChoices(models), ['gemma-4-31b-it:free', 'qwen-small:free', 'zero-cost']);
});

test('streams a free model answer and reports its source', async () => {
  const deltas = [];
  globalThis.puter = { ai: {
    listModels: async () => [{ id: 'gemma-4-31b-it:free' }],
    chat: async (_messages, options) => {
      assert.equal(options.model, 'gemma-4-31b-it:free');
      assert.equal(options.stream, true);
      assert.equal(options.fallback, false);
      return (async function* () { yield { type: 'text', text: 'Hello' }; yield { type: 'text', text: ' world' }; })();
    }
  } };
  const result = await cloudGenerate([{ role: 'user', content: 'Hi' }], { onDelta: value => deltas.push(value) });
  assert.deepEqual(result, { answer: 'Hello world', model: 'gemma-4-31b-it:free' });
  assert.deepEqual(deltas, ['Hello', 'Hello world']);
});

test('rejects a catalog with no free model', async () => {
  globalThis.puter.ai.listModels = async () => [{ id: 'paid', costs: { input: 1, output: 1 }, input_cost_key: 'input', output_cost_key: 'output' }];
  await assert.rejects(() => cloudGenerate([{ role: 'user', content: 'Hi' }]), /No zero-cost cloud model/);
});

test('tries the next free model when one returns an error', async () => {
  const used = [];
  globalThis.puter.ai.listModels = async () => [{ id: 'gemma-4-31b-it:free' }, { id: 'qwen:free' }];
  globalThis.puter.ai.chat = async (_messages, options) => {
    used.push(options.model);
    return (async function* () {
      if (options.model.startsWith('gemma')) yield { type: 'error', message: 'Temporary problem' };
      else yield { type: 'text', text: 'Fallback answer' };
    })();
  };
  const result = await cloudGenerate([{ role: 'user', content: 'Hi' }]);
  assert.equal(result.answer, 'Fallback answer');
  assert.deepEqual(used, ['gemma-4-31b-it:free', 'qwen:free']);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../public/research.js', import.meta.url), 'utf8');
const { searchWikipedia, shortWikipediaAnswer } = await import(`data:text/javascript,${encodeURIComponent(source)}`);

test('makes a source preview from Wikipedia search and extracts', async () => {
  const urls = [];
  globalThis.fetch = async url => {
    urls.push(String(url));
    if (String(url).includes('list=search')) return { ok: true, json: async () => ({ query: { search: [{ title: 'Binary search tree', snippet: '<span>Tree</span> data structure' }] } }) };
    return { ok: true, json: async () => ({ query: { pages: { 1: { title: 'Binary search tree', extract: 'A binary search tree keeps smaller keys on the left.' } } } }) };
  };
  const result = await searchWikipedia('What is a binary search tree?');
  assert.match(result.context, /smaller keys on the left/);
  assert.match(result.fallback, /not a generated explanation/);
  assert.match(result.fallback, /https:\/\/en\.wikipedia\.org\/wiki\/Binary_search_tree/);
  assert.equal(urls.length, 2);
  assert.ok(urls.every(url => url.includes('origin=*')));
  assert.equal(new URL(urls[0]).searchParams.get('srsearch'), 'binary search tree');
  assert.match(shortWikipediaAnswer(result), /From Wikipedia: A binary search tree/);
});

test('uses search snippets when article extracts fail', async () => {
  globalThis.fetch = async url => String(url).includes('list=search')
    ? { ok: true, json: async () => ({ query: { search: [{ title: 'AI', snippet: 'A <b>useful</b> field' }] } }) }
    : { ok: false };
  const result = await searchWikipedia('AI');
  assert.match(result.context, /A useful field/);
  assert.doesNotMatch(result.context, /<b>/);
});

test('reports an empty result honestly', async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ query: { search: [] } }) });
  const result = await searchWikipedia('unfindable');
  assert.match(result.fallback, /could not find/);
  assert.equal(shortWikipediaAnswer(result), null);
});

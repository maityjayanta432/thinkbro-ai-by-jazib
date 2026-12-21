import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../public/tools.js', import.meta.url), 'utf8');
const { buildVideo, buildGame, buildApp } = await import(`data:text/javascript,${encodeURIComponent(source)}`);

test('video scenes and visual theme respond to the prompt', async () => {
  const ocean = await buildVideo('Create a short video about ocean waves at sunrise');
  const space = await buildVideo('Create a video of a galaxy');
  assert.equal(ocean.theme, 'ocean');
  assert.equal(ocean.scenes.length, 3);
  assert.match(ocean.scenes[0].text, /ocean waves/i);
  assert.match(ocean.scenes[1].text, /waves/i);
  assert.equal(space.theme, 'space');
  assert.notDeepEqual(ocean.scenes.map(scene => scene.color), space.scenes.map(scene => scene.color));
});

test('Flappy Flight remains a playable standalone HTML game without AI', async () => {
  const html = await buildGame('Make me a Flappy Bird game', () => { throw new Error('AI should not be called'); });
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<canvas id="game"/);
  assert.match(html, /pointerdown/);
  assert.match(html, /<\/html>$/i);
});

test('simple app templates work without a model', async () => {
  const noModel = () => { throw new Error('AI should not be called'); };
  const stopwatch = await buildApp('Build a stopwatch', noModel);
  const flashcards = await buildApp('Build a flashcard app', noModel);
  assert.match(stopwatch, /id="pause"/);
  assert.match(stopwatch, /performance\.now/);
  assert.match(flashcards, /id="flip"/);
  assert.match(flashcards, /front\.value\.trim/);
});

test('custom app keeps complete HTML when a model adds a code fence', async () => {
  const html = await buildApp('Build a custom color picker', async (_messages, limit) => {
    assert.equal(limit, 1600);
    return '```html\n<!doctype html><html><body><input type="color"></body></html>\n```\nDone.';
  });
  assert.equal(html, '<!doctype html><html><body><input type="color"></body></html>');
});

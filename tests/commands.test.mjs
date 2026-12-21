import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, openCommand } from '../public/commands.js';

test('opens known sites and keeps the browser choice honest', () => {
  const action = parseCommand('open Amazon in Chrome');
  assert.equal(action.kind, 'site');
  assert.equal(action.url, 'https://www.amazon.in/');
  assert.equal(action.requestedBrowser.toLowerCase(), 'chrome');
  let opened;
  assert.equal(openCommand(action, url => { opened = url; return { opener: 'site' }; }), true);
  assert.equal(opened, action.url);
});

test('encodes map queries and never turns an unknown URL into an action', () => {
  assert.equal(parseCommand('open maps for Kolkata Victoria Memorial').url, 'https://www.google.com/maps/search/?api=1&query=Kolkata%20Victoria%20Memorial');
  assert.equal(parseCommand('open https://untrusted.example').kind, 'unknown');
  assert.equal(parseCommand('open Edge').kind, 'browser');
  assert.equal(parseCommand('What is Amazon?'), null);
});

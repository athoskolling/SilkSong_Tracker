// Tests for the offline copy (docs/CONTRACTS.md section 6a): where the service worker may be registered, and
// that its list of files matches the repository. A file missing from the list would only be noticed offline.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { offlineAllowed } from '../js/offline.js';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8');
const list = (folder, pattern) => readdirSync(new URL(folder, root)).filter((name) => pattern.test(name)).map((name) => folder + name);

// The literal array in sw.js, read as text: the file runs only inside a browser's worker.
function shellFiles() {
  const match = read('sw.js').match(/const SHELL = \[([\s\S]*?)\];/);
  assert.ok(match, 'sw.js has a SHELL list');
  return [...match[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

test('offlineAllowed: https sites yes, http no, this computer only with ?offline', () => {
  assert.equal(offlineAllowed('https:', 'example.github.io', ''), true);
  assert.equal(offlineAllowed('http:', 'example.github.io', ''), false);
  assert.equal(offlineAllowed('http:', 'localhost', ''), false);
  assert.equal(offlineAllowed('http:', '127.0.0.1', '?offline'), true);
  assert.equal(offlineAllowed('http:', 'localhost', '?offline&emulator'), false);
  assert.equal(offlineAllowed('http:', 'example.org', '?offline'), false);
});

test('sw.js lists every page, script, stylesheet and font of the site', () => {
  const expected = [
    ...list('', /\.html$/),
    ...list('js/', /\.js$/),
    ...list('css/', /\.css$/),
    ...list('css/fonts/', /\.woff2$/),
    'data/regions.json',
    'data/items.json',
    'data/endings.json',
    'manifest.webmanifest',
  ];
  const shell = new Set(shellFiles());
  assert.deepEqual(expected.filter((path) => !shell.has(path)), []);
});

test('every file sw.js lists exists, once, with a relative path', () => {
  const shell = shellFiles();
  assert.equal(new Set(shell).size, shell.length);
  for (const path of shell) {
    assert.ok(!path.startsWith('/') && !path.includes('..'), `${path} is relative`);
    assert.ok(existsSync(new URL(path, root)), `${path} exists`);
  }
});

test('the manifest uses relative paths and icons that exist', () => {
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.ok(!manifest.start_url.startsWith('/') && !manifest.scope.startsWith('/'));
  for (const icon of manifest.icons) assert.ok(existsSync(new URL(icon.src, root)), icon.src);
});

test('every page links the manifest and has a description', () => {
  for (const page of list('', /\.html$/)) {
    const html = read(page);
    assert.match(html, /<link rel="manifest" href="manifest\.webmanifest">/, page);
    assert.match(html, /<meta name="description" content="[^"]{40,}">/, page);
  }
});

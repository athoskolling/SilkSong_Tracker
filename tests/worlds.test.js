// worlds.test.js: every colour world in css/base.css keeps its text readable (WCAG AA), worked out from the
// tokens themselves. The lightness of each token is fixed and only hue and strength change from world to world,
// but a strong hue still moves the contrast a little, so every world is measured.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../css/base.css', import.meta.url), 'utf8');
const { regions } = JSON.parse(readFileSync(new URL('../data/regions.json', import.meta.url), 'utf8'));

function readWorlds() {
  const pattern = /\[data-world="([a-z-]+)"\] \{ --wh: ([\d.]+); --wc: ([\d.]+); --lh: ([\d.]+); --lc: ([\d.]+); \}/g;
  return new Map([...css.matchAll(pattern)].map(([, id, wh, wc, lh, lc]) => [id, { wh, wc, lh, lc }]));
}

// The value of one token as [L, C, h], for example oklch(0.2 calc(var(--wc) * 0.75) var(--wh)).
function tokenIn(name, world) {
  const [, value] = css.match(new RegExp(`--${name}: oklch\\((.+)\\);`));
  const numbers = value.replace(/var\(--(\w+)\)/g, (_, key) => world[key]).replace(/calc\(([\d.]+) \* ([\d.]+)\)/g, (_, a, b) => a * b);
  return numbers.split(' ').map(Number);
}

const toLab = ([L, C, h]) => [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)];
const mix = (a, b, share) => a.map((value, i) => value * share + b[i] * (1 - share));

// Oklab to linear sRGB (Björn Ottosson's matrices), clipped to what a screen can show, then WCAG luminance.
function luminance([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const clip = (value) => Math.min(1, Math.max(0, value));
  const red = clip(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const green = clip(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const blue = clip(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one, other) {
  const [low, high] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

const worlds = readWorlds();

test('every Region has its own colour world', () => {
  for (const region of regions) assert.ok(worlds.has(region.id), `css/base.css has no world for ${region.id}`);
});

test('text, controls and buttons keep their contrast in every world', () => {
  for (const [id, world] of worlds) {
    const color = (name) => toLab(tokenIn(name, world));
    const lit = mix(color('light'), color('ground'), 0.16);
    const surfaces = { deep: color('deep'), well: color('well'), ground: color('ground'), raised: color('raised'), lit };
    const check = (what, value, least) => assert.ok(value >= least, `${id}: ${what} is ${value.toFixed(2)}, needs ${least}`);

    for (const [surface, value] of Object.entries(surfaces)) {
      for (const text of ['ink', 'soft', 'light', 'lost']) check(`${text} on ${surface}`, contrast(color(text), value), 4.5);
    }
    // --lost also stands on its own tinted plates ("Choice point"), and dark text on filled buttons and tabs.
    check('lost on its plate', contrast(color('lost'), mix(color('lost'), color('ground'), 0.22)), 4.5);
    check('deep on light', contrast(color('deep'), color('light')), 4.5);
    check('deep on lost', contrast(color('deep'), color('lost')), 4.5);
    for (const surface of ['ground', 'raised', 'well']) check(`edge on ${surface}`, contrast(color('edge'), surfaces[surface]), 3);
  }
});

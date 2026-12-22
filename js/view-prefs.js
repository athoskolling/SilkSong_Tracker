// view-prefs.js: remembers how the player likes to see a page, on this device only (docs/CONTRACTS.md section 3,
// "Viewing preferences"). Never Progress: not synced, not in a backup, and losing it costs one click.
// "Show everything" is left out on purpose: a spoiler switch must not stay on by itself.

const ROUTE_KEY = 'silksong-guide:route-view:v1';

export function readRouteView() {
  try {
    const stored = JSON.parse(globalThis.localStorage.getItem(ROUTE_KEY)) || {};
    return { onlyNow: stored.onlyNow === true, hideDone: stored.hideDone === true };
  } catch {
    return { onlyNow: false, hideDone: false }; // storage blocked, or not JSON
  }
}

export function writeRouteView({ onlyNow, hideDone }) {
  try {
    globalThis.localStorage.setItem(ROUTE_KEY, JSON.stringify({ onlyNow, hideDone }));
  } catch {
    // a convenience only
  }
}

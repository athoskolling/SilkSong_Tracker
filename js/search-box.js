// search-box.js: the search on every page. A button in the header (or the "/" key) opens a dialog; each result
// is the same row as on the Route, so an entry can be read, ticked or made the Goal without leaving the page.
//
// What matches is decided by search.js, what is a spoiler by reveal.js, how a row reads by entry-view.js. This
// file only opens the dialog, listens and draws. The data is loaded the first time the dialog opens.

import { loadData, pageHref } from './data.js';
import { loadProgress, setDone, onProgressChange, loadGoal, setGoal, onGoalChange } from './progress.js';
import { buildGuide, readRun, makeEntryView } from './entry-view.js';
import { revealRule } from './reveal.js';
import { searchGuide } from './search.js';
import { h, svg, entryRow, switchControl } from './render.js';

const MAX_ROWS = 20; // enough to scan; a longer list means "type more", not "scroll more"

export function startSearch() {
  const frame = document.querySelector('.site-header .frame');
  const nav = frame && frame.querySelector('.site-nav');
  if (!nav || typeof HTMLDialogElement === 'undefined') return; // no dialog support: the site works without search

  const openButton = h(
    'button',
    { type: 'button', class: 'search-open', 'aria-haspopup': 'dialog', 'aria-keyshortcuts': '/' },
    svg('svg', { viewBox: '0 0 20 20', 'aria-hidden': 'true' }, svg('circle', { cx: 8.5, cy: 8.5, r: 5.5 }), svg('path', { d: 'M12.7 12.7 L18 18' })),
    h('span', { class: 'search-open-label' }, 'Search')
  );
  nav.before(openButton);

  const input = h('input', { type: 'search', class: 'field-input', id: 'search-input', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'search' });
  const status = h('p', { class: 'plate-help search-status', role: 'status' });
  const results = h('div', { class: 'search-results' });
  const dialog = h(
    'dialog',
    { class: 'search', 'aria-labelledby': 'search-label' },
    h(
      'div',
      { class: 'search-head' },
      h('label', { class: 'field-label', id: 'search-label', for: 'search-input' }, 'Search the guide'),
      h('button', { type: 'button', class: 'dock-link', 'data-action': 'search-close' }, 'Close'),
      input,
      switchControl('search-show-all', 'Show everything, spoilers included', false),
      status
    ),
    results
  );
  document.body.append(dialog);

  const state = { done: new Set(), visited: new Set(), showAll: false };
  let guide = null;
  let starting = null;

  // Loads the guide once. A failure is shown in the dialog, and the next opening tries again.
  function start() {
    starting ??= (async () => {
      const loaded = buildGuide(await loadData());
      const progress = await loadProgress();
      state.done = progress.done;
      state.visited = progress.visited;
      onProgressChange((next) => {
        state.done = next.done;
        state.visited = next.visited;
        if (dialog.open) render();
      });
      onGoalChange(() => dialog.open && render());
      guide = loaded;
    })().catch((error) => {
      starting = null;
      throw error;
    });
    return starting;
  }

  async function open() {
    if (dialog.open) return;
    dialog.showModal();
    input.focus();
    input.select();
    try {
      await start();
      render();
    } catch (error) {
      console.error(error);
      status.textContent = error.message;
    }
  }

  function render() {
    if (!guide) return;
    const active = document.activeElement;
    const key = results.contains(active) ? active.dataset.focusKey : null;
    const revealed = revealRule(state, guide.items, guide.regions);
    const found = searchGuide(input.value, guide, revealed);
    const run = readRun(guide, state.done, loadGoal());
    const rows = found.entries.slice(0, MAX_ROWS).map((item) => {
      // A row in a Region that is still hidden (typed by its whole name) links to the Region, not to the row.
      const row = state.showAll || !revealed(item.regionId) ? '' : `#entry-${item.id}`;
      const view = makeEntryView(item, guide, run);
      return entryRow(
        { ...view, isNext: false, regionName: guide.regionNameOf(item.regionId), regionHref: pageHref('region.html', { id: item.regionId }, guide.sample) + row },
        { idPrefix: 'search-', flagChoice: true }
      );
    });

    status.textContent = statusText(found);
    results.replaceChildren(
      ...[
        found.regions.length
          ? h(
              'ul',
              { class: 'search-regions', 'aria-label': 'Regions' },
              ...found.regions.map((region) => h('li', {}, h('a', { href: pageHref('region.html', { id: region.id }, guide.sample) }, region.name)))
            )
          : null,
        rows.length ? h('ol', { class: 'entries', 'aria-label': 'Entries' }, ...rows) : null,
      ].filter(Boolean)
    );
    if (key) results.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
  }

  function statusText({ regions, entries, hidden }) {
    if (!input.value.trim()) return 'Type a name, a type, a region or a word from the text.';
    const parts = [];
    if (entries.length > MAX_ROWS) parts.push(`Showing the first ${MAX_ROWS} of ${entries.length} entries. Type more to narrow it down.`);
    else if (entries.length) parts.push(`${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}.`);
    else if (!regions.length && !hidden) parts.push('Nothing in the guide matches. Try fewer letters or another word.');
    if (hidden) parts.push(`${hidden} more in regions you have not visited. Type the full name, or show everything.`);
    return parts.join(' ');
  }

  openButton.addEventListener('click', open);
  // "/" opens it from anywhere except where "/" is something the player is typing.
  document.addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('input:not([type="checkbox"], [type="radio"]), select, textarea, [contenteditable]')) return;
    event.preventDefault();
    open();
  });

  input.addEventListener('input', () => {
    results.scrollTop = 0;
    render();
  });
  dialog.addEventListener('change', (event) => {
    if (!event.target.closest('[data-action="search-show-all"]')) return;
    state.showAll = event.target.checked;
    render();
  });
  // Closing forgets "Show everything": like on every page, a spoiler switch does not stay on by itself.
  dialog.addEventListener('close', () => {
    state.showAll = false;
    dialog.querySelector('[data-action="search-show-all"]').checked = false;
  });

  dialog.addEventListener('click', async (event) => {
    // A press on the dark area around the box (the dialog element itself) or on Close, or a link to follow.
    if (event.target === dialog || event.target.closest('[data-action="search-close"]')) {
      dialog.close();
      return;
    }
    if (event.target.closest('a:not([target])')) {
      dialog.close(); // a link to a row on this same page only scrolls, so the box must get out of the way
      return;
    }
    const button = event.target.closest('[data-action="toggle-done"], [data-action="toggle-goal"]');
    const item = button && guide && guide.itemsById.get(button.dataset.id);
    if (!item) return;
    if (button.dataset.action === 'toggle-goal') {
      const clearing = loadGoal() === item.id;
      setGoal(clearing ? null : item.id);
      status.textContent = clearing ? `Goal cleared: ${item.name}.` : `Your goal is now ${item.name}.`;
      return;
    }
    const value = !state.done.has(item.id);
    try {
      await setDone(item.id, value);
      status.textContent = `${value ? 'Marked as done' : 'Marked as not done'}: ${item.name}`;
    } catch (error) {
      console.error(error);
      status.textContent = 'That change could not be saved. Try again.';
    }
  });
}

// endings-page.js: the Endings page (<body data-page="endings">). Each Ending with what it still needs and
// which others it closes for good (docs/CONTRACTS.md sections 2b and 5).
//
// Same split as the other pages: this file asks data.js, progress.js and endings.js, turns the answers into a
// plain "view" object, and render.js draws it. main.js is loaded on this page too and does what every page
// does (sample banner, the sync line in the footer, the search box, the email sign-in link).

import { loadData, pageHref } from './data.js';
import { configureProgress, loadProgress, setDone, onProgressChange, loadGoal, setGoal, onGoalChange } from './progress.js';
import { endingStates } from './endings.js';
import { buildGuide, readRun, makeEntryView } from './entry-view.js';
import { revealRule } from './reveal.js';
import { renderMessage, renderEndingsShell, renderEndingsBody, joinNames } from './render.js';

run();

async function run() {
  const app = document.getElementById('app');
  try {
    await runEndingsPage(app);
  } catch (error) {
    // A data bug throws on purpose (for example a cycle in `requires`); say so instead of a blank page.
    console.error(error);
    document.title = 'Something went wrong | Silksong guide';
    renderMessage(app, {
      heading: 'Something went wrong',
      paragraphs: [`The page could not be built: ${error.message}`, 'Reload the page. If it happens again, tell the person who maintains the guide.'],
    });
  }
}

async function runEndingsPage(app) {
  let data;
  try {
    data = await loadData();
  } catch (error) {
    document.title = 'Guide data not loaded | Silksong guide';
    renderMessage(app, { heading: 'The guide could not be loaded', paragraphs: [error.message] });
    return;
  }
  configureProgress({ items: data.items, dataVersion: data.dataVersion, sample: data.sample });
  const guide = buildGuide(data);
  const { regions, items, endings, sample, itemsById } = guide;

  // showAll is session-only on purpose, like on every other page: it is a spoiler switch.
  const state = { done: new Set(), visited: new Set(), showAll: false };

  // An Ending's name is a spoiler. It follows the rule for entries: shown once every Region its conditions
  // happen in is revealed. One already reached is always shown.
  function buildView() {
    const run = readRun(guide, state.done, loadGoal());
    const revealed = revealRule(state, items, regions);
    const states = endingStates(endings, state.done, items, regions);
    const isShown = (ending) => ending.state === 'reached' || ending.conditions.every((id) => revealed(itemsById.get(id).regionId));
    const titles = new Map(states.map((ending, i) => [ending.id, isShown(ending) ? ending.name : `Ending ${i + 1}`]));
    const namesOf = (ids) => joinNames(ids.map((id) => titles.get(id)));

    return {
      showAll: state.showAll,
      count: { done: states.filter((ending) => ending.state === 'reached').length, total: states.length },
      endings: states.map((ending) => ({
        id: ending.id,
        title: titles.get(ending.id),
        source: ending.source,
        shown: isShown(ending),
        state: ending.state,
        stateText: stateText(ending),
        warning: warningText(ending, namesOf),
        // The page already says which Endings close, so its rows carry no "Choice point" of their own.
        rows: ending.conditions.map((id) => {
          const item = itemsById.get(id);
          return {
            ...makeEntryView(item, guide, run),
            choice: null,
            regionName: guide.regionNameOf(item.regionId),
            regionHref: `${pageHref('region.html', { id: item.regionId }, sample)}#entry-${id}`,
          };
        }),
      })),
    };
  }

  function stateText(ending) {
    if (ending.state === 'reached') return 'Reached';
    if (ending.state === 'closed') return 'Closed on this run';
    if (ending.available) return 'You can reach it now';
    const n = ending.missing.length;
    return `${n} ${n === 1 ? 'step' : 'steps'} left`;
  }

  function warningText(ending, namesOf) {
    if (ending.state === 'closed') return `${namesOf(ending.closedBy)} came first, so this ending can no longer be reached on this run.`;
    if (ending.closes.length === 0) return '';
    const them = ending.closes.length === 1 ? 'it' : 'them';
    return `Reaching this ending closes ${namesOf(ending.closes)} for good. Reach ${them} first if you want every ending.`;
  }

  // The elements are replaced on every render, so put keyboard focus back on the same control.
  function render() {
    const active = document.activeElement;
    const key = active && active.dataset ? active.dataset.focusKey : null;
    renderEndingsBody(layout, buildView());
    if (key) app.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
  }

  const layout = renderEndingsShell(app);
  const progress = await loadProgress();
  state.done = progress.done;
  state.visited = progress.visited;
  onProgressChange((next) => {
    state.done = next.done;
    state.visited = next.visited;
    render();
  });
  onGoalChange(() => render());

  app.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="toggle-done"], [data-action="toggle-goal"]');
    const item = button && itemsById.get(button.dataset.id);
    if (!item) return;
    if (button.dataset.action === 'toggle-goal') {
      const clearing = loadGoal() === item.id;
      setGoal(clearing ? null : item.id);
      announce(clearing ? `Goal cleared: ${item.name}.` : `Your goal is now ${item.name}.`);
      return;
    }
    const value = !state.done.has(item.id);
    try {
      await setDone(item.id, value);
      announce(`${value ? 'Marked as done' : 'Marked as not done'}: ${item.name}`);
    } catch (error) {
      console.error(error);
      announce('That change could not be saved. Try again.');
    }
  });

  app.addEventListener('change', (event) => {
    if (!event.target.closest('[data-action="show-all"]')) return;
    state.showAll = event.target.checked;
    render();
  });

  render();
}

function announce(text) {
  const live = document.getElementById('announcer');
  live.textContent = '';
  live.textContent = text;
}

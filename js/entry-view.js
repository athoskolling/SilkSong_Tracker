// entry-view.js: turns an entry plus the player's Progress into the plain "view" object render.js draws as one
// row of the thread. Shared by the Region and Route pages (main.js), the Endings page and the search box, so an
// entry reads the same everywhere. No page, no storage: the caller hands in the data and the state.

import { pageHref } from './data.js';
import { isAvailable, missingFor, directMissingFor, nextStep, routeIds } from './requirements.js';
import { closedEntries, choiceAt } from './endings.js';
import { joinNames, needsText } from './render.js';

// The data (what loadData returns) with the lookups every page needs.
export function buildGuide({ regions, items, endings, sample }) {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const regionsById = new Map(regions.map((region) => [region.id, region]));
  // The one place that decides what is on the Route (docs/CONTRACTS.md section 5, "the Route rule").
  // It depends on the data only, so it is worked out once. Nothing else in the page tests `kind`,
  // `counts` or `missable` for this.
  const onRoute = routeIds(items, regions);
  return {
    regions,
    items,
    endings,
    sample,
    itemsById,
    regionsById,
    onRoute,
    routeOrder: items.filter((item) => onRoute.has(item.id)).sort((a, b) => a.step - b.step),
    // Ids are unique across entries and Regions (contract section 1), so one lookup serves both.
    nameOf(id) {
      const found = itemsById.get(id) || regionsById.get(id);
      return found ? found.name : id;
    },
    regionNameOf(regionId) {
      const region = regionsById.get(regionId);
      return region ? region.name : regionId;
    },
  };
}

// What the Run looks like now, worked out once per render:
//   closed   entries an Ending has closed for this Run (js/endings.js)
//   settled  done plus closed: what "next" and "holding you up" must not wait for. Never shown as done.
export function readRun(guide, done, goalId) {
  const closed = closedEntries(guide.endings, done, guide.items);
  const settled = new Set([...done, ...closed]);
  return { done, closed, settled, goalId, nextId: nextStep(settled, guide.items, guide.regions) };
}

// One row, with everything render.js needs already decided. `run` comes from readRun.
export function makeEntryView(item, guide, run) {
  const closed = run.closed.has(item.id);
  const available = !closed && isAvailable(item.id, run.done, guide.items, guide.regions);
  return {
    id: item.id,
    name: item.name,
    kind: item.kind,
    type: item.type,
    toolColor: item.toolColor,
    regionId: item.regionId,
    area: item.area || '',
    how: item.how,
    step: item.step,
    source: item.source,
    missable: item.missable === true,
    missableNote: item.missableNote || '',
    done: run.done.has(item.id),
    closed,
    available,
    isNext: run.nextId === item.id,
    isGoal: run.goalId === item.id,
    onRoute: guide.onRoute.has(item.id),
    needs: closed ? null : needsLine(item, available, guide, run.done),
    choice: choiceView(item.id, guide, run.done),
  };
}

// The "Choice point" before an entry that would close open Endings for good. It says how many, not which:
// their names are spoilers, and the Endings page has them.
export function choiceView(entryId, guide, done) {
  const count = choiceAt(entryId, guide.endings, done).length;
  return count > 0 ? { count, href: pageHref('endings.html', {}, guide.sample) } : null;
}

// "Needs A, B" when something stands in the way; "Needs A, done" when the entry's own
// requirements are all met; nothing when the entry has none.
function needsLine(item, available, guide, done) {
  if (!available) {
    const direct = directMissingFor(item.id, done, guide.items, guide.regions);
    if (direct.length === 0) return null;
    // Only the direct requirements by name; the rest of the chain is a count (shared helper).
    const chain = missingFor(item.id, done, guide.items, guide.regions);
    return { text: needsText(direct.map(guide.nameOf), chain.length), missing: true };
  }
  if (item.requires.length > 0) {
    return { text: `Needs ${joinNames(item.requires.map(guide.nameOf))}, done`, missing: false };
  }
  return null;
}

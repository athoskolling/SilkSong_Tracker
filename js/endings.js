// endings.js: what each Ending still needs, and what reaching one closes for good (docs/CONTRACTS.md section 2b).
// Pure, like requirements.js: no page, no storage, no fetch. The rules come only from endings.json
// (`conditions`, `locksOut`) and from `missable` on entries; no game fact is written here.

import { missingFor, isAvailable } from './requirements.js';

// Reached = every condition done. An Ending with no conditions can never be shown to be reached.
function isReached(ending, doneSet) {
  return ending.conditions.length > 0 && ending.conditions.every((id) => doneSet.has(id));
}

// The reached Endings that lock this one out. An Ending already reached cannot be taken away.
function closersOf(ending, endings, doneSet) {
  if (isReached(ending, doneSet)) return [];
  return endings.filter((other) => isReached(other, doneSet) && other.locksOut.includes(ending.id)).map((other) => other.id);
}

function isOpen(ending, endings, doneSet) {
  return !isReached(ending, doneSet) && closersOf(ending, endings, doneSet).length === 0;
}

// The still open Endings that reaching `ending` would close.
function wouldClose(ending, endings, doneSet) {
  if (isReached(ending, doneSet)) return [];
  return endings.filter((other) => ending.locksOut.includes(other.id) && isOpen(other, endings, doneSet)).map((other) => other.id);
}

// One row per Ending: { id, name, source, conditions, state, available, missing, closes, closedBy }.
//   state      'reached' | 'closed' (another Ending was reached first) | 'open'
//   missing    every entry id still not done on the way, conditions included, in route order
//   available  open, and every condition not done yet can be done now
// Sorted by the `step` of the last condition: the Route already puts the fights in the order that keeps
// every Ending reachable, so this is also the safe order to do them in.
export function endingStates(endings, doneSet, items, regions) {
  const stepOf = new Map(items.map((item) => [item.id, item.step]));
  const lastStep = (ending) => Math.max(0, ...ending.conditions.map((id) => stepOf.get(id) ?? 0));

  return [...endings]
    .sort((a, b) => lastStep(a) - lastStep(b))
    .map((ending) => {
      const closedBy = closersOf(ending, endings, doneSet);
      let state = 'open';
      if (isReached(ending, doneSet)) state = 'reached';
      else if (closedBy.length > 0) state = 'closed';

      const left = new Set();
      for (const id of ending.conditions) {
        const before = missingFor(id, doneSet, items, regions); // throws on an unknown id, like requirements.js
        if (doneSet.has(id)) continue;
        before.forEach((missingId) => left.add(missingId));
        left.add(id);
      }
      const conditionsLeft = ending.conditions.filter((id) => !doneSet.has(id));
      return {
        id: ending.id,
        name: ending.name,
        source: ending.source,
        conditions: [...ending.conditions],
        state,
        available: state === 'open' && conditionsLeft.length > 0 && conditionsLeft.every((id) => isAvailable(id, doneSet, items, regions)),
        missing: [...left].sort((a, b) => stepOf.get(a) - stepOf.get(b)),
        closes: wouldClose(ending, endings, doneSet),
        closedBy,
      };
    });
}

// The entries this Run can no longer do: conditions of a closed Ending that are not done, are marked `missable`
// and are not also a condition of an Ending that is still open. Why `missable` too: `locksOut` says the Ending
// is gone, not that the entry is, and `missable` is where the data says an entry can be lost.
// The pages add these ids to the done set they hand to nextStep and holdingYouUp, so the Route goes on past a
// fight that no longer exists. They are never written to Progress and never counted as done.
export function closedEntries(endings, doneSet, items) {
  const missable = new Set(items.filter((item) => item.missable === true).map((item) => item.id));
  const stillNeeded = new Set(endings.filter((ending) => isOpen(ending, endings, doneSet)).flatMap((ending) => ending.conditions));
  const closed = new Set();
  for (const ending of endings) {
    if (closersOf(ending, endings, doneSet).length === 0) continue;
    for (const id of ending.conditions) {
      if (!doneSet.has(id) && missable.has(id) && !stillNeeded.has(id)) closed.add(id);
    }
  }
  return closed;
}

// "Choice point" (DESIGN.md section 6): would marking this entry done reach an Ending that closes others?
// Returns the ids of the Endings that would close; [] when the entry is not a choice.
export function choiceAt(entryId, endings, doneSet) {
  if (doneSet.has(entryId)) return [];
  const after = new Set([...doneSet, entryId]);
  const closing = new Set();
  for (const ending of endings) {
    if (!ending.conditions.includes(entryId) || !isReached(ending, after)) continue;
    wouldClose(ending, endings, doneSet).forEach((id) => closing.add(id));
  }
  return [...closing];
}

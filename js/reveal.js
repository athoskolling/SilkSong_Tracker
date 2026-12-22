// reveal.js: the spoiler rule, in one place (DESIGN.md section 6). A Region's entries are shown when the player
// asked to read ahead, or when the Region is open and either Visited or has something done in it.
// Pure: it gets the state and the data, and returns a question the page can ask per Region.

import { isRegionAvailable } from './requirements.js';

// state = { done: Set, visited: Set, showAll: boolean }. Answers are remembered, so asking per row is cheap;
// make a new one after every change to the state.
export function revealRule(state, items, regions) {
  const withDone = new Set(items.filter((item) => state.done.has(item.id)).map((item) => item.regionId));
  const answers = new Map();
  return (regionId) => {
    if (!answers.has(regionId)) {
      const shown = state.showAll || (isRegionAvailable(regionId, state.done, regions) && (state.visited.has(regionId) || withDone.has(regionId)));
      answers.set(regionId, shown);
    }
    return answers.get(regionId);
  };
}

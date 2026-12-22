// search.js: finds entries and Regions by what the player types (docs/CONTRACTS.md section 2c). Pure: the
// search box (js/search-box.js) hands in the data and the spoiler rule and draws the answer.

// "Druid's Eye" -> "druids eye", "Élan" -> "elan": case, accents, apostrophes and punctuation never decide a match.
function plain(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Lower is better. The name decides first; a match only in the text around it comes last.
function rankOf(query, name, words, surroundings) {
  if (name === query) return 0;
  if (name.startsWith(query)) return 1;
  if (` ${name}`.includes(` ${query}`)) return 2; // starts a later word of the name
  if (words.every((word) => name.includes(word))) return 3;
  if (words.every((word) => name.includes(word) || surroundings.includes(word))) return 4;
  return -1;
}

// revealed(regionId) -> boolean is the page's spoiler rule (js/reveal.js). A match in a Region that is not
// revealed is only counted, except when the player typed its whole name: then they already know it.
// Returns { regions: Region[], entries: item[], hidden: number }, best match first, ties in route order.
export function searchGuide(query, { items, regions }, revealed) {
  const wanted = plain(query);
  if (!wanted) return { regions: [], entries: [], hidden: 0 };
  const words = wanted.split(' ');
  const regionNames = new Map(regions.map((region) => [region.id, region.name]));

  const found = [];
  let hidden = 0;
  for (const item of items) {
    const surroundings = plain(`${item.type} ${regionNames.get(item.regionId)} ${item.area || ''} ${item.how}`);
    const rank = rankOf(wanted, plain(item.name), words, surroundings);
    if (rank < 0) continue;
    if (rank > 0 && !revealed(item.regionId)) hidden += 1;
    else found.push({ item, rank });
  }
  found.sort((a, b) => a.rank - b.rank || a.item.step - b.item.step);

  return {
    regions: regions.filter((region) => words.every((word) => plain(region.name).includes(word))),
    entries: found.map(({ item }) => item),
    hidden,
  };
}

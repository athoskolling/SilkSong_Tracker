// render.js: builds the pages' DOM (Region, Home, Route, Account) from plain "view" objects made in main.js.
// It never reads Progress, never calls requirements.js and never fetches: main.js does that and hands
// over finished facts (done, available, next, needs text...). Text from data goes in through
// textContent only, never innerHTML.

import { iconUrl, withIconFallback } from './icons.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ backdrop

// The faint picture behind every page (DESIGN.md section 9, IMAGES.md). Two sources, one look:
//   - a Region page uses its own hero picture (renderShell below), so the file is downloaded once;
//   - every other page uses the picture named HERE for that page and nowhere else.
// The pictures are original artwork drawn for this guide (tools/make-backgrounds.mjs writes them), one SVG per
// page in img/backdrop/, so no game screenshot and no outside credit is involved. To give a page a different
// picture, change its entry; to turn a page's backdrop off, set it to null. A page that is not listed has none.
const BACKDROP_CREDIT = 'Original artwork drawn for this guide.';
const SITE_BACKDROPS = {
  home: 'img/backdrop/home.svg',
  route: 'img/backdrop/route.svg',
  trackers: 'img/backdrop/trackers.svg',
  rosaries: 'img/backdrop/rosaries.svg',
  builds: 'img/backdrop/builds.svg',
  goal: 'img/backdrop/goal.svg',
  account: 'img/backdrop/account.svg',
  // Not pages: what a Locked Region shows (it must not show the Region's own picture), and what any message
  // page (data not loaded, Region not found, something went wrong) shows. Every page has a background.
  locked: 'img/backdrop/locked.svg',
  default: 'img/backdrop/default.svg',
};

function siteBackdropFor(page) {
  const src = SITE_BACKDROPS[page] || SITE_BACKDROPS.default; // a page not listed still gets the default
  // Resolved against this module so it works under /<repository>/ on GitHub Pages, like the data files.
  return src ? { src: new URL('../' + src, import.meta.url).href, position: '50% 40%', credit: BACKDROP_CREDIT } : null;
}

// Puts the layer first in <main> (and the class that lets it sit behind the content), or takes it away.
// Call it right after the page's replaceChildren: that call removes whatever was in <main>.
// `backdrop` = { src, position } or null. The layer is decoration: aria-hidden, empty alt.
function setBackdrop(app, backdrop) {
  app.querySelector(':scope > .backdrop')?.remove();
  app.classList.toggle('has-backdrop', Boolean(backdrop));
  if (!backdrop) return;
  app.prepend(
    h(
      'div',
      { class: 'backdrop', 'aria-hidden': 'true' },
      h('img', { src: backdrop.src, alt: '', decoding: 'async', style: { objectPosition: backdrop.position || '50% 40%' } })
    )
  );
}

// For every page that is not a Region page. Also writes the footer credit, the way a Region page credits its
// hero, because a picture is never shown without its credit.
function applySiteBackdrop(app) {
  const backdrop = siteBackdropFor(document.body.dataset.page);
  setBackdrop(app, backdrop);
  const credit = document.getElementById('credit');
  if (!credit) return;
  credit.hidden = !backdrop;
  credit.textContent = backdrop ? `Backdrop image: ${backdrop.credit}` : '';
}

// ---------------------------------------------------------------- tiny helpers

// The pixel-art icon in front of an entry's name (js/icons.js). Decoration: the type is also written in the row.
function entryIcon(entry) {
  return withIconFallback(h('img', { class: 'entry-icon', src: iconUrl(entry), alt: '', width: 64, height: 64, loading: 'lazy', decoding: 'async' }));
}

// h('div', { class: 'x', 'data-id': 'y' }, 'text', childElement) -> element.
// Attributes with a null, undefined or false value are skipped.
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (name === 'checked') el.checked = Boolean(value);
    else if (name === 'style') Object.assign(el.style, value);
    else el.setAttribute(name, value === true ? '' : String(value));
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child);
  }
  return el;
}

export function svg(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  el.append(...children);
  return el;
}

// "mask-shard" -> "Mask shard" (type is a free label stored as a slug; interface copy is sentence case).
export function typeLabel(type) {
  const text = String(type || '').replace(/-/g, ' ').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

// Many entry names hold a comma themselves ("Mask Shard, Far Wall"), and a comma between such names would read
// as one more name. Then the list is separated with semicolons.
function separatorFor(names) {
  return names.some((name) => name.includes(',')) ? '; ' : ', ';
}

// ["A", "B", "C"] -> "A, B and C"; ["A, x", "B", "C"] -> "A, x; B; and C"
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  const separator = separatorFor(names);
  const last = separator === '; ' ? '; and ' : ' and ';
  return `${names.slice(0, -1).join(separator)}${last}${names[names.length - 1]}`;
}

// "A, B and C", or "A, B, C and 2 more" when the list is longer than `max`. Long lists would wrap to
// many lines on a phone, so Home's Locked cards, entry requirement lines and the holding sentence share this.
export function listWithMore(names, max) {
  if (names.length <= max) return joinNames(names);
  const shown = names.slice(0, max);
  const separator = separatorFor(shown);
  return `${shown.join(separator)}${separator === '; ' ? ';' : ''} and ${names.length - max} more`;
}

// The "Needs ..." text every page shares (contract section 5, "Needs lines on every page"). It names only
// the direct requirements not done (at most three, then "and N more") and, when the full chain is longer,
// counts the rest: "Needs Lace, plus 3 earlier steps". One helper so Home, Region, Route, Trackers and
// Rosaries cannot disagree. `directNames` are names in step order; `chainLength` is how many ids the full
// chain (missingFor / missingForRegion) holds. Returns null when nothing direct is missing.
export function needsText(directNames, chainLength) {
  if (directNames.length === 0) return null;
  const earlier = Math.max(0, chainLength - directNames.length);
  const tail = earlier > 0 ? `, plus ${earlier} earlier ${earlier === 1 ? 'step' : 'steps'}` : '';
  return `Needs ${listWithMore(directNames, 3)}${tail}`;
}

// ------------------------------------------------------------------ messages

// A plain page for errors and dead ends: one h1, what happened, what to do next. role="alert" so a screen
// reader announces it when it appears (the boot guard does the same).
// message = { heading, paragraphs: [string], links: [{ text, href }] }
export function renderMessage(app, message) {
  const creditLine = document.getElementById('credit');
  if (creditLine) creditLine.hidden = true;
  const links = (message.links || []).map((link) => h('a', { href: link.href }, link.text));
  app.replaceChildren(
    h(
      'div',
      { class: 'frame main-plain' },
      h(
        'div',
        { class: 'plate message', role: 'alert' },
        h('h1', { class: 'plate-heading' }, message.heading),
        ...(message.paragraphs || []).map((text) => h('p', { class: 'plate-text' }, text)),
        links.length ? h('p', { class: 'plate-text' }, ...links.flatMap((a, i) => (i ? [' ', a] : [a]))) : null
      )
    )
  );
  // After replaceChildren, which removes whatever was in <main>: a message shows the default background, never a Region's.
  setBackdrop(app, siteBackdropFor('default'));
}

// ------------------------------------------------------------------- the shell

// "hero--picture" switches on the text band in css/components.css, which a hero without a picture does not need.
function heroClasses(locked, hasPicture) {
  return ['hero', locked ? 'hero--locked' : '', hasPicture ? 'hero--picture' : ''].filter(Boolean).join(' ');
}

// The parts that do not change when the player marks something: hero, title, start thread.
// Built once per Region (and again only if the Region flips between Locked and Available).
// Returns the element that renderBody fills.
export function renderShell(app, view) {
  const locked = view.mode === 'locked';
  const intro = locked
    ? 'Locked. You cannot enter yet. Finish what is below and this region opens.'
    : view.region.summary;

  // A Locked Region never shows its picture: the hero is the plain gradient (less to spoil).
  const showImage = !locked && view.region.heroUrl;
  const image = showImage
    ? h('img', {
        class: 'hero-img',
        src: view.region.heroUrl,
        alt: '', // decorative: the Region name is the heading
        style: { objectPosition: view.region.heroPosition || '50% 40%' },
      })
    : null;

  const hero = h(
    'section',
    { class: heroClasses(locked, Boolean(image)) },
    image,
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('a', { class: 'crumb', href: view.homeHref }, 'All regions'),
      h('h1', { class: 'hero-title' }, view.region.name),
      h('p', { class: 'hero-intro' }, intro)
    )
  );

  const layout = h('div', { class: 'layout' });
  const content = h(
    'div',
    { class: 'frame' },
    h(
      'div',
      { class: 'content' },
      h('div', { class: locked ? 'start-thread is-dashed' : 'start-thread', 'aria-hidden': 'true' }),
      layout
    ),
    // The foot of the page: on to the next Region, or back to all of them after the last one.
    h(
      'nav',
      { class: 'region-next', 'aria-label': 'Next region' },
      view.nextRegion
        ? h('a', { class: 'region-next-link', href: view.nextRegion.href }, h('span', { class: 'region-next-label' }, 'Next region'), h('span', { class: 'region-next-name' }, view.nextRegion.name), h('span', { class: 'region-next-arrow', 'aria-hidden': 'true' }, '→'))
        : h('a', { class: 'region-next-link', href: view.homeHref }, h('span', { class: 'region-next-label' }, 'That is the last region'), h('span', { class: 'region-next-name' }, 'Back to all regions'), h('span', { class: 'region-next-arrow', 'aria-hidden': 'true' }, '→'))
    )
  );

  app.replaceChildren(hero, content);
  // The same file and position as the hero, so the browser fetches it once. None for a Locked Region.
  // A Locked Region gets the shared locked picture (nothing of the Region's own, so nothing to spoil).
  setBackdrop(app, showImage ? { src: view.region.heroUrl, position: view.region.heroPosition } : siteBackdropFor(locked ? 'locked' : 'default'));
  return layout;
}

// -------------------------------------------------------------------- the body

// Replaces what changes with Progress: the entry list (or the Locked list) and the side plate.
export function renderBody(layout, view) {
  const column = mainColumn(view);
  const side = sidePlate(view);
  layout.className = column ? 'layout' : 'layout layout--side-only';
  layout.replaceChildren(...[column, side].filter(Boolean));
}

function mainColumn(view) {
  const parts = [];

  if (view.mode === 'locked') {
    parts.push(h('h2', { class: 'visually-hidden' }, 'What this region needs'));
    parts.push(lockedChain(view));
    if (view.showEntries) {
      parts.push(h('h2', { class: 'list-heading list-heading--spaced' }, 'Entries in this region'));
      parts.push(entryList(view.entries));
    }
  } else if (view.showEntries) {
    parts.push(h('h2', { class: 'visually-hidden' }, 'Entries in this region'));
    parts.push(entryList(view.entries));
  }

  return parts.length ? h('div', { class: 'main-column' }, ...parts) : null;
}

// ---- entries on the thread

function entryList(entries) {
  return h('ol', { class: 'entries' }, ...entries.flatMap(entryRows));
}

function markClasses(entry) {
  const parts = ['mark', entry.kind === 'task' ? 'mark--knot' : 'mark--bead'];
  if (entry.done) parts.push('is-done');
  else if (!entry.available) parts.push('is-blocked');
  if (entry.isNext && !entry.done) parts.push('is-next');
  return parts.join(' ');
}

// The "Source" link that ends an entry's meta line. Many links share a page, so the name says
// which entry it is for. It opens in a new tab, hence rel="noopener noreferrer".
function sourceLink(entry) {
  if (!entry.source) return null;
  return h(
    'a',
    {
      class: 'source-link',
      href: entry.source,
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': `Source for ${entry.name}`,
    },
    'Source'
  );
}

// The "Make this my goal" control (docs/CONTRACTS.md section 5, "Goal"). The visible words come first in the
// accessible name and the entry's name follows in hidden text, so a screen reader knows which row it is on
// (WCAG 2.5.3, label in name). aria-pressed carries the state and the words change as well, so the state is
// never colour alone. Pressing it when pressed clears the Goal; the page's click handler does that.
// entry = { id, name, isGoal }
function goalButton(entry) {
  const pressed = entry.isGoal === true;
  return h(
    'button',
    {
      type: 'button',
      class: 'goal-btn',
      'aria-pressed': String(pressed),
      'data-action': 'toggle-goal',
      'data-id': entry.id,
      'data-focus-key': `goal:${entry.id}`,
    },
    svg(
      'svg',
      { class: 'goal-icon', viewBox: '0 0 24 14', 'aria-hidden': 'true' },
      svg('path', { class: 'line', d: 'M1 7 H23' }),
      svg('ellipse', { class: 'eye', cx: 6, cy: 7, rx: 3, ry: 4.6 })
    ),
    h('span', {}, pressed ? 'Your goal' : 'Make this my goal', h('span', { class: 'visually-hidden' }, `: ${entry.name}`))
  );
}

// The control at the foot of an entry row. A done entry has none: nothing is left to follow (Athos, GOAL-4).
function goalActions(entry) {
  return entry.done || entry.closed ? null : h('div', { class: 'entry-actions' }, goalButton(entry));
}

// An entry's row, with the "Choice point" row before it when marking it would close an Ending for good.
function entryRows(entry) {
  return entry.choice ? [choiceRow(entry.choice), entryRow(entry)] : [entryRow(entry)];
}

// How many Endings the next step closes; which ones is a link, because their names are spoilers.
function choiceText(choice) {
  return `The next step closes ${choice.count === 1 ? 'an ending' : `${choice.count} endings`} for good on this run. `;
}

export function choiceFlag(choice) {
  return `Closes ${choice.count === 1 ? 'an ending' : `${choice.count} endings`} for good`;
}

function choiceRow(choice) {
  return h(
    'li',
    { class: 'entry entry--choice' },
    h(
      'div',
      { class: 'entry-rail' },
      h('span', { class: 'entry-thread', 'aria-hidden': 'true' }),
      h('span', { class: 'mark mark--knot mark--static mark--choice', 'aria-hidden': 'true' })
    ),
    h(
      'div',
      { class: 'entry-body choice-plate' },
      h('p', { class: 'choice-label' }, 'Choice point'),
      h('p', { class: 'choice-text' }, choiceText(choice), h('a', { href: choice.href }, 'See which before you go on'))
    )
  );
}

// `idPrefix` keeps ids unique when the same entry is also on the page underneath (the search box).
// `regionHref` adds the Region as a link, for lists that mix Regions. `flagChoice` says it closes an Ending in a
// few words on the row itself, where there is no "Choice point" row before it.
export function entryRow(entry, { idPrefix = '', flagChoice = false } = {}) {
  const needsId = `${idPrefix}needs-${entry.id}`;
  const rowClasses = ['entry'];
  if (entry.done) rowClasses.push('is-done');
  if (entry.isNext) rowClasses.push('entry--next');

  const threadClasses = ['entry-thread'];
  if (entry.done) threadClasses.push('is-clear');
  if (!entry.available) threadClasses.push('is-blocked');

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'entry-mark',
      'aria-pressed': String(entry.done),
      'aria-label': entry.name,
      'aria-describedby': entry.needs ? needsId : null,
      'data-action': 'toggle-done',
      'data-id': entry.id,
      'data-focus-key': `done:${entry.id}`,
    },
    h('span', { class: markClasses(entry) })
  );

  const meta = h(
    'div',
    { class: 'entry-meta' },
    h('span', {}, typeLabel(entry.type)),
    entry.regionHref ? regionLink(entry.regionHref, entry.regionName) : null,
    entry.area ? h('span', {}, entry.area) : null,
    entry.closed ? h('span', { class: 'flag-missable' }, 'Closed on this run') : null,
    entry.missable && !entry.closed ? h('span', { class: 'flag-missable' }, 'Can be missed') : null,
    flagChoice && entry.choice ? h('span', { class: 'flag-missable' }, choiceFlag(entry.choice)) : null,
    entry.isNext && !entry.done ? h('span', { class: 'flag-next' }, 'Next on the route') : null,
    sourceLink(entry)
  );

  const body = h(
    'div',
    { class: 'entry-body' },
    h(
      'div',
      { class: 'entry-head' },
      h('span', { class: 'entry-name' }, entryIcon(entry), entry.name),
      // A row off the Route says so in words (not colour only) where other rows show their Step.
      entry.onRoute === false
        ? h('span', { class: 'entry-step' }, 'Not on the route')
        : h('span', { class: 'entry-step num' }, `Step ${entry.step}`)
    ),
    meta,
    h('p', { class: 'entry-how' }, entry.how),
    entry.missable && entry.missableNote ? h('p', { class: 'entry-needs' }, entry.missableNote) : null,
    entry.needs
      ? h('p', { id: needsId, class: entry.needs.missing ? 'entry-needs is-missing' : 'entry-needs' }, entry.needs.text)
      : null,
    goalActions(entry)
  );

  return h(
    'li',
    { class: rowClasses.join(' '), id: `${idPrefix}entry-${entry.id}` },
    h('div', { class: 'entry-rail' }, h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }), toggle),
    body
  );
}

// ---- a Locked Region: what is missing, in route order, ending with the Region itself

function lockedChain(view) {
  const rows = view.chain.map((entry) => {
    const markParts = ['mark', 'mark--static', entry.kind === 'task' ? 'mark--knot' : 'mark--bead'];
    markParts.push(entry.done ? 'is-done' : 'is-blocked');

    const stateText = entry.done ? (entry.kind === 'task' ? 'Done' : 'Collected') : 'Not done yet';

    return h(
      'li',
      { class: entry.done ? 'entry is-done' : 'entry' },
      h(
        'div',
        { class: 'entry-rail' },
        h('span', { class: entry.done ? 'entry-thread is-clear' : 'entry-thread is-blocked', 'aria-hidden': 'true' }),
        h('span', { class: markParts.join(' '), 'aria-hidden': 'true' })
      ),
      h(
        'div',
        { class: 'entry-body' },
        h('span', { class: 'entry-name' }, entryIcon(entry), entry.name),
        h('div', { class: 'entry-meta' }, h('span', {}, `${typeLabel(entry.type)} in ${entry.regionName}`), sourceLink(entry)),
        h('p', { class: entry.done ? 'entry-state' : 'entry-state is-missing' }, stateText),
        entry.done ? null : h('p', { class: 'entry-link' }, h('a', { href: entry.regionHref }, `Go to ${entry.regionName}`))
      )
    );
  });

  const regionRow = h(
    'li',
    { class: 'entry entry-region' },
    h(
      'div',
      { class: 'entry-rail' },
      h('span', { class: 'mark mark--bead mark--static mark--region', 'aria-hidden': 'true' })
    ),
    h(
      'div',
      { class: 'entry-body' },
      h('span', { class: 'entry-name' }, view.region.name),
      h('p', { class: 'entry-note' }, 'Opens when the steps above are done.')
    )
  );

  return h('ol', { class: 'chain' }, ...rows, regionRow);
}

// ---- the side plate

function sidePlate(view) {
  if (view.noEntries) {
    return h(
      'aside',
      { class: 'plate' },
      h('h2', { class: 'plate-heading' }, 'Not in the guide yet'),
      h('p', { class: 'plate-text' }, 'Its entries ship in a later batch.')
    );
  }

  const toggles = h(
    'div',
    { class: 'toggles' },
    view.mode === 'open' ? switchControl('visited', 'I have visited this region', view.visited) : null,
    switchControl('show-all', 'Show everything, spoilers included', view.showAll)
  );

  if (!view.showEntries) {
    return h(
      'aside',
      { class: 'plate' },
      h('h2', { class: 'plate-heading' }, 'Its entries stay hidden'),
      h('p', { class: 'plate-text' }, 'They appear once you visit the region. Turn on show everything if you want to read ahead.'),
      toggles
    );
  }

  return h(
    'aside',
    { class: 'plate plate--counts' },
    h('h2', { class: 'plate-heading' }, 'Your thread here'),
    countBlock('collectibles', 'Collectibles', view.counts.collectibles),
    countBlock('tasks', 'Tasks', view.counts.tasks),
    toggles,
    h(
      'p',
      { class: 'plate-help' },
      'A bead is a collectible. Most count toward your totals; a few are only tracked and do not. A knot is a task: it adds nothing by itself but opens something else. A dashed thread means something is still missing.'
    )
  );
}

// A real checkbox with a label, drawn as a switch by CSS. main.js listens for "change".
export function switchControl(action, label, checked) {
  return h(
    'label',
    { class: 'switch' },
    h('input', {
      type: 'checkbox',
      class: 'switch-input',
      checked,
      'data-action': action,
      'data-focus-key': action,
    }),
    h('span', { class: 'switch-track', 'aria-hidden': 'true' }),
    h('span', { class: 'switch-text' }, label)
  );
}

// "1 of 3" with the needle-and-thread bar under it. Options:
//   needle    draw the needle at the filled end (the Region card leaves it out)
//   complete  fill the thread in bronze instead of silk (a finished Region)
//   card      the smaller type of the Region card
function countBlock(kind, label, count, { needle = true, complete = false, card = false } = {}) {
  const text = `${count.done} of ${count.total}`;
  const percent = count.total > 0 ? Math.min(100, Math.round((count.done / count.total) * 100)) : 0;

  const needleSvg = needle
    ? svg(
        'svg',
        { class: 'bar-needle', width: 28, height: 18, viewBox: '0 0 28 18', 'aria-hidden': 'true', style: `left: calc(${percent}% - 22px)` },
        svg('path', { class: 'line', d: 'M3 9 H27' }),
        svg('ellipse', { class: 'eye', cx: 4.5, cy: 9, rx: 2.3, ry: 3.6 })
      )
    : null;

  const barClasses = ['bar', `bar--${kind}`];
  if (complete) barClasses.push('bar--complete');
  if (card) barClasses.push('bar--card');

  return h(
    'div',
    { class: card ? 'count-block count-block--card' : 'count-block' },
    h('div', { class: `count-row count-row--${kind}` }, h('span', {}, label), h('span', { class: 'count-value num' }, text)),
    h(
      'div',
      {
        class: barClasses.join(' '),
        role: 'progressbar',
        'aria-label': `${label}: ${text}`,
        'aria-valuemin': 0,
        'aria-valuemax': count.total,
        'aria-valuenow': count.done,
      },
      h('div', { class: 'bar-track' }),
      h('div', { class: 'bar-fill', style: { width: `${percent}%` } }),
      needleSvg
    )
  );
}

// ------------------------------------------------------------ holding you up

function pluralEntries(n) {
  return `${n} ${n === 1 ? 'entry' : 'entries'}`;
}

// The one sentence for "holding you up", used on Home and in the Route rail so both read the same.
// item = { entries: [{ name, regionName }], regions: [name] }. Copy follows DESIGN.md section 6:
// "Blocks X and 1 more entry in <Region>", "Blocks the region <Region>".
// Up to two sentences, so none carries two "and" clauses:
//   regions  "Blocks the regions A, B, C and 8 more, with 54 entries in them."
//   entries  "Blocks X and 4 more entries in <Region>." (after a regions sentence: "Also blocks ...")
// Entries inside a blocked Region are counted into that Region's sentence and are not named again.
export function blocksText(item) {
  const inBlockedRegion = (entry) => item.regions.includes(entry.regionName);
  const covered = item.entries.filter(inBlockedRegion);
  const others = item.entries.filter((entry) => !inBlockedRegion(entry));

  const sentences = [];
  if (item.regions.length) {
    const one = item.regions.length === 1;
    let text = `Blocks the ${one ? 'region' : 'regions'} ${listWithMore(item.regions, 3)}`;
    if (covered.length) text += `, with ${pluralEntries(covered.length)} in ${one ? 'it' : 'them'}`;
    sentences.push(`${text}.`);
  }
  if (others.length) sentences.push(`${sentences.length ? 'Also blocks' : 'Blocks'} ${otherEntriesText(others)}.`);
  return sentences.join(' ');
}

// "X in <Region>", or "X and N more entries" (plus " in <Region>" when they all sit in one Region).
function otherEntriesText(entries) {
  const first = entries[0];
  const rest = entries.length - 1;
  if (rest === 0) return `${first.name} in ${first.regionName}`;
  const more = `${first.name} and ${rest} more ${rest === 1 ? 'entry' : 'entries'}`;
  return entries.every((entry) => entry.regionName === first.regionName) ? `${more} in ${first.regionName}` : more;
}

// The list used on Home and in the Route rail. items: [{ id, name, kind, entries, regions }]
// The mark is hollow (not dashed): a blocker is something the player can do now.
function holdingList(items) {
  return h(
    'ul',
    { class: 'holding-list' },
    ...items.map((item) =>
      h(
        'li',
        { class: 'holding-item' },
        h('span', { class: `mark ${item.kind === 'task' ? 'mark--knot' : 'mark--bead'} holding-mark`, 'aria-hidden': 'true' }),
        h(
          'div',
          {},
          h('span', { class: 'holding-name' }, item.name),
          h('p', { class: 'holding-text' }, blocksText(item))
        )
      )
    )
  );
}

// ---------------------------------------------------------------------- home

// Hero, and the place the body fills. Built once. Returns the element renderHomeBody fills.
export function renderHomeShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short hero--home' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Every collectible.', h('br'), 'Every ending.'),
      h('p', { class: 'hero-intro' }, 'Mark what you have, see what comes next, and see what each locked region still needs.')
    )
  );

  const body = h('div', { class: 'content' });
  app.replaceChildren(hero, h('div', { class: 'frame' }, body));
  applySiteBackdrop(app);
  return body;
}

// view: see runHomePage in main.js.
export function renderHomeBody(body, view) {
  body.replaceChildren(
    h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }),
    h(
      'div',
      { class: 'layout layout--home' },
      h('div', { class: 'home-main' }, nextPlate(view), view.goal ? goalPlate(view.goal) : null, holdingSection(view)),
      totalsPlate(view.totals)
    ),
    regionsSection(view.regions)
  );
}

// The one outside map the guide links to (CONTRACTS section 1 allows this Silksong address; no agent opens it).
// The guide has no map of its own (Athos, 2026-10-22). Home and the Trackers page both use it.
export const MAPGENIE_URL = 'https://mapgenie.io/hollow-knight-silksong/';

function nextPlate(view) {
  const actions = [
    h('a', { href: view.routeHref }, 'See the whole route'),
    h('a', { href: MAPGENIE_URL, target: '_blank', rel: 'noopener' }, 'Map on MapGenie'),
  ];

  if (view.next) {
    actions.push(h('a', { href: view.next.regionHref }, `Open ${view.next.regionName}`));
    actions.push(goalButton(view.next));
    return h(
      'section',
      { class: 'next-plate', 'aria-labelledby': 'next-heading' },
      h('span', { class: 'next-label' }, 'Next on the route'),
      h('h2', { class: 'next-name', id: 'next-heading' }, view.next.name),
      h(
        'div',
        { class: 'entry-meta next-meta' },
        h('span', {}, typeLabel(view.next.type)),
        h('span', {}, view.next.regionName),
        h('span', { class: 'num' }, `Step ${view.next.step}`),
        sourceLink(view.next)
      ),
      h('p', { class: 'next-how' }, view.next.how),
      view.next.choice
        ? h('p', { class: 'choice-text choice-text--plate' }, choiceText(view.next.choice), h('a', { href: view.next.choice.href }, 'See which before you go on'))
        : null,
      h('p', { class: 'next-actions' }, ...actions)
    );
  }

  // Nothing to point at: say why and where to look instead.
  let heading = 'Nothing is available right now';
  let text = 'Finish what is holding you up, below, to open more of the route.';
  if (!view.hasEntries) {
    heading = 'Nothing in the guide yet';
    text = 'The guide has no entries yet.';
  } else if (view.allDone) {
    heading = view.closedCount > 0 ? 'Everything you can still do is done' : 'Everything on the route is done';
    text =
      view.closedCount > 0
        ? `Every step still open on this run is marked done. ${pluralEntries(view.closedCount)} closed when you chose an ending.`
        : 'Every step on the route so far is marked done. Extras that are not on the route stay on their Region pages.';
  }
  return h(
    'section',
    { class: 'next-plate', 'aria-labelledby': 'next-heading' },
    h('span', { class: 'next-label' }, 'Next on the route'),
    h('h2', { class: 'next-name', id: 'next-heading' }, heading),
    h('p', { class: 'next-how' }, text),
    h('p', { class: 'next-actions' }, ...actions)
  );
}

// The Home plate for the Goal (docs/CONTRACTS.md section 5). A plain dashed plate, not the stitched one, so
// "Next on the route" stays the only stitched plate on the page. goal = { name, type, regionName, done, left,
// firstAvailable: { name, type, regionName } | null, href }. main.js passes no goal when there is none or
// when the stored id is no longer in the guide, so the plate never needs an empty state.
function goalPlate(goal) {
  const firstColumn = h(
    'div',
    {},
    h('p', { class: 'goal-plate-name' }, goal.name),
    h('div', { class: 'entry-meta' }, h('span', {}, typeLabel(goal.type)), h('span', {}, goal.regionName)),
    h(
      'p',
      { class: 'goal-plate-count' },
      goal.done ? 'Done.' : goal.closed ? 'Closed on this run: an ending you reached took it away.' : [h('strong', { class: 'num' }, String(goal.left)), ' left, the goal included.']
    )
  );
  const secondColumn =
    !goal.done && !goal.closed && goal.firstAvailable
      ? h(
          'div',
          {},
          h('p', { class: 'goal-plate-label' }, 'Available now'),
          h('p', { class: 'goal-plate-first' }, goal.firstAvailable.name),
          h(
            'div',
            { class: 'entry-meta' },
            h('span', {}, typeLabel(goal.firstAvailable.type)),
            h('span', {}, goal.firstAvailable.regionName)
          )
        )
      : null;
  return h(
    'section',
    { class: 'plate goal-plate', 'aria-labelledby': 'goal-plate-heading' },
    h('h2', { class: 'plate-heading', id: 'goal-plate-heading' }, 'Your goal'),
    h('div', { class: 'goal-plate-body' }, firstColumn, secondColumn),
    h('p', { class: 'next-actions' }, h('a', { href: goal.href }, goal.done || goal.closed ? 'Open your goal' : 'See everything it needs'))
  );
}

function holdingSection(view) {
  return h(
    'section',
    { 'aria-labelledby': 'holding-heading' },
    h('h2', { class: 'section-heading', id: 'holding-heading' }, 'What is holding you up'),
    h('p', { class: 'section-intro' }, 'The things you are missing that block the most entries or a whole region.'),
    view.holding.length
      ? holdingList(view.holding)
      : h('p', { class: 'section-intro holding-empty' }, 'Nothing is blocked right now.'),
    h('p', { class: 'holding-more' }, h('a', { href: view.routeHref }, 'See everything on the route'))
  );
}

function totalsPlate(totals) {
  return h(
    'aside',
    { class: 'plate plate--counts', 'aria-labelledby': 'thread-heading' },
    h('h2', { class: 'plate-heading', id: 'thread-heading' }, 'Your thread'),
    countBlock('collectibles', 'Collectibles', totals.collectibles),
    countBlock('tasks', 'Tasks', totals.tasks),
    totals.endings
      ? h(
          'div',
          {},
          countBlock('tasks', 'Endings', totals.endings),
          h('p', { class: 'totals-link' }, h('a', { href: totals.endings.href }, 'See what each ending needs'))
        )
      : null,
    totals.byType.length
      ? h(
          'div',
          {},
          h('h3', { class: 'type-heading' }, 'Collectibles by type'),
          h(
            'dl',
            { class: 'type-list' },
            ...totals.byType.map((row) =>
              h('div', { class: 'type-row' }, h('dt', {}, typeLabel(row.type)), h('dd', { class: 'num' }, `${row.done} of ${row.total}`))
            )
          )
        )
      : null
  );
}

function regionsSection(cards) {
  return h(
    'section',
    { class: 'regions', 'aria-labelledby': 'regions-heading' },
    h('h2', { class: 'section-heading section-heading--big', id: 'regions-heading' }, 'Regions'),
    h(
      'p',
      { class: 'section-intro section-intro--wide' },
      'A region opens when you meet what it needs. Entries in regions you have not visited stay hidden until you visit them or choose to show everything.'
    ),
    cards.length
      ? h('ul', { class: 'region-grid' }, ...cards.map((card) => h('li', {}, regionCard(card))))
      : h('p', { class: 'section-intro' }, 'The guide has no regions yet.')
  );
}

const CARD_LABELS = {
  complete: 'Complete',
  visited: 'Visited',
  available: 'Available',
  locked: 'Locked',
  empty: 'Not in the guide yet',
};

// One Region card, in exactly one of five states. card: see regionCard in main.js.
function regionCard(card) {
  const stateRow = h(
    'div',
    { class: 'card-state' },
    card.state === 'empty' ? null : h('span', { class: `state-dot state-dot--${card.state}`, 'aria-hidden': 'true' }),
    CARD_LABELS[card.state]
  );

  const parts = [stateRow, h('h3', { class: 'card-name' }, card.name)];

  if (card.state === 'complete' || card.state === 'visited') {
    // A Region with no Collectibles shows its Tasks, so the card still has a count to read.
    const useTasks = card.collectibles.total === 0;
    parts.push(
      useTasks
        ? countBlock('tasks', 'Tasks', card.tasks, { needle: false, card: true })
        : countBlock('collectibles', 'Collectibles', card.collectibles, { needle: false, card: true, complete: card.state === 'complete' })
    );
  } else if (card.state === 'available') {
    parts.push(h('p', { class: 'card-note' }, 'Not visited yet. Its entries are hidden.'));
  } else if (card.state === 'locked') {
    if (card.needs) parts.push(h('p', { class: 'card-needs' }, card.needs));
    parts.push(h('p', { class: 'card-note' }, 'Its entries stay hidden.'));
  } else {
    parts.push(h('p', { class: 'card-note' }, 'Its entries ship in a later batch.'));
  }
  if (card.hasNext) parts.push(h('p', { class: 'card-next' }, 'Next on the route is here'));

  const thumb = card.heroUrl
    ? h(
        'div',
        { class: 'card-thumb' },
        h('img', { src: card.heroUrl, alt: '', loading: 'lazy', style: { objectPosition: card.heroPosition } })
      )
    : null;

  const classes = `region-card region-card--${card.state}${card.hasNext ? ' region-card--next' : ''}`;
  const inner = [thumb, h('div', { class: 'card-body' }, ...parts)];
  // A Region with no entries has nothing to open, so its card is not a link.
  return card.state === 'empty' ? h('div', { class: classes }, ...inner) : h('a', { class: classes, href: card.href }, ...inner);
}

// --------------------------------------------------------------------- route

// Hero, and the layout renderRouteBody fills. Built once. Returns the layout element.
export function renderRouteShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Route'),
      h('p', { class: 'hero-intro' }, 'Every step across all regions, in order. Anything waiting on something else shows what it needs.')
    )
  );

  const layout = h('div', { class: 'layout layout--route' });
  app.replaceChildren(
    hero,
    h('div', { class: 'frame' }, h('div', { class: 'content' }, h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }), layout))
  );
  applySiteBackdrop(app);
  return layout;
}

// view: see runRoutePage in main.js. The rail comes first in the document so keyboard users meet
// the filters before the list; CSS puts it on the right on a wide screen.
export function renderRouteBody(layout, view) {
  layout.replaceChildren(routeRail(view), routeList(view));
}

function routeRail(view) {
  return h(
    'aside',
    { class: 'plate plate--rail route-rail', 'aria-labelledby': 'filters-heading' },
    h('h2', { class: 'plate-heading', id: 'filters-heading' }, 'Show on the route'),
    h(
      'div',
      { class: 'toggles' },
      switchControl('only-now', 'Only what I can do now', view.onlyNow),
      switchControl('hide-done', 'Hide finished steps', view.hideDone),
      switchControl('show-all', 'Show everything, spoilers included', view.showAll)
    ),
    // The Route is long: this is the way back to where the player is in it.
    view.next ? h('p', { class: 'rail-jump' }, h('a', { href: `#entry-${view.next.id}`, 'data-focus-key': 'jump-next' }, `Go to the next step: ${view.next.name}`)) : null,
    h(
      'section',
      { class: 'rail-section', 'aria-labelledby': 'rail-holding-heading' },
      h('h2', { class: 'plate-subheading', id: 'rail-holding-heading' }, 'Holding you up'),
      view.holding.length
        ? holdingList(view.holding)
        : h('p', { class: 'plate-help' }, 'Nothing is blocked right now.')
    )
  );
}

// The legend sits after the list (DESIGN.md section 6), on a phone too. It used to be the rail's last
// line, but the rail comes first on a phone, which put the legend above the list.
function routeLegend() {
  return h(
    'p',
    { class: 'plate-help route-legend' },
    'A bead is a collectible. Most count toward your totals; a few are only tracked and do not. A knot is a task: it adds nothing by itself but opens something else. A dashed thread means something is still missing.'
  );
}

function routeList(view) {
  if (!view.hasEntries) {
    return h('div', { class: 'main-column' }, h('p', { class: 'plate-text' }, 'The guide has no entries yet.'));
  }
  if (view.groups.length === 0) {
    return h('div', { class: 'main-column' }, h('p', { class: 'plate-text' }, 'No steps match these choices. Turn one off to see more.'));
  }
  return h(
    'div',
    { class: 'main-column route-list' },
    ...view.groups.map((group, i) => routeGroup(group, i === view.groups.length - 1)),
    routeLegend()
  );
}

function routeGroup(group, isLast) {
  const range =
    group.firstStep === group.lastStep ? `Step ${group.firstStep}` : `Steps ${group.firstStep} to ${group.lastStep}`;
  const headingId = `group-${group.regionId}-${group.firstStep}`;

  const hidden = group.hiddenCount
    ? h(
        'li',
        { class: 'entry entry--hidden' },
        h(
          'div',
          { class: 'entry-rail' },
          h('span', { class: 'entry-thread', 'aria-hidden': 'true' }),
          h('span', { class: 'mark mark--bead mark--static mark--region', 'aria-hidden': 'true' })
        ),
        h(
          'div',
          { class: 'entry-body' },
          h(
            'p',
            { class: 'entry-note' },
            group.locked
              ? `${pluralEntries(group.hiddenCount)} hidden. They appear once this region is open and you visit it.`
              : `${group.rows.length ? 'And ' : ''}${pluralEntries(group.hiddenCount)} hidden until you visit this region.`
          )
        )
      )
    : null;

  return h(
    'section',
    { class: isLast ? 'route-group is-last' : 'route-group', 'aria-labelledby': headingId },
    h(
      'div',
      { class: 'route-head' },
      h('div', { class: 'entry-rail' }, h('span', { class: 'entry-thread', 'aria-hidden': 'true' })),
      h(
        'div',
        { class: 'route-head-body' },
        // The Region name is the link to its page (T31); the accessible name is the name itself.
        h('h2', { class: 'route-name', id: headingId }, h('a', { href: group.href }, group.name)),
        h('span', { class: 'route-meta' }, h('span', { class: 'num' }, range))
      )
    ),
    h('ol', { class: 'entries' }, ...group.rows.flatMap(entryRows), hidden)
  );
}

// ---------------------------------------------------------------- sync status

// One sentence for a sync status from progress.js. Used by the footer line on every page and
// by the Account plate. The time is written out ("at 14:32") instead of "just now", because a
// line that never refreshes must not go stale.
export function syncText(status) {
  if (status.state === 'syncing') return 'Syncing your progress.';
  if (status.state === 'synced') {
    if (!status.at) return 'Synced with your account.';
    const time = new Date(status.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `Synced with your account at ${time}.`;
  }
  if (status.state === 'error') {
    // progress.js already writes a full sentence, including that Progress is safe on this device.
    return status.message || 'Could not sync with your account. Your progress is saved on this device.';
  }
  return 'Saved on this device.';
}

// ------------------------------------------------------------------- account

// The Account page: a short hero and one column. The sign-in plate (rebuilt whenever its state
// changes) and the message line (never rebuilt, so its aria-live announcements are not lost).
// Returns { plate, message }.
export function renderAccountShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Account and backup'),
      h('p', { class: 'hero-intro' }, 'Your progress is saved on this device. Sign in to keep it in sync everywhere.')
    )
  );

  const plate = h('section', { class: 'plate', 'aria-labelledby': 'account-heading' });
  const message = h('p', { class: 'form-message', 'aria-live': 'polite' });
  const content = h(
    'div',
    { class: 'frame' },
    h(
      'div',
      { class: 'content' },
      h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }),
      h('div', { class: 'account-column' }, plate, message)
    )
  );

  app.replaceChildren(hero, content);
  applySiteBackdrop(app);
  return { plate, message };
}

// kind: 'error' or 'info'. Empty text clears the line.
export function setAccountMessage(message, text, kind = 'info') {
  message.textContent = text;
  message.className = kind === 'error' ? 'form-message is-error' : 'form-message';
}

function countText(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

// view = { phase, busy, email, user: { email, displayName }, syncText, combined }
// phase: 'checking' | 'signed-out' | 'needs-email' | 'signed-in'
export function renderAccountPlate(plate, view) {
  const heading = (text) => h('h2', { class: 'plate-heading', id: 'account-heading' }, text);

  if (view.phase === 'checking') {
    plate.replaceChildren(heading('Account'), h('p', { class: 'plate-text' }, 'Checking whether you are signed in.'));
  } else if (view.phase === 'needs-email') {
    plate.replaceChildren(heading('Finish signing in'), ...needsEmailParts(view));
  } else if (view.phase === 'signed-in') {
    plate.replaceChildren(heading('Your account'), ...signedInParts(view));
  } else {
    plate.replaceChildren(heading('Sign in to sync'), ...signedOutParts(view));
  }
}

function emailForm(view, { label, action, buttonText }) {
  return h(
    'form',
    { 'data-action': action, novalidate: true },
    h('label', { class: 'field-label', for: 'email-in' }, label),
    h(
      'div',
      { class: 'field-row' },
      h('input', {
        class: 'field-input',
        id: 'email-in',
        name: 'email',
        type: 'email',
        autocomplete: 'email',
        placeholder: 'you@example.com',
        value: view.email,
        'data-focus-key': 'email',
      }),
      h(
        'button',
        { type: 'submit', class: 'button button--secondary', disabled: view.busy, 'data-focus-key': action },
        buttonText
      )
    )
  );
}

function signedOutParts(view) {
  return [
    // Sample mode keeps Progress apart and never syncs; say so before the buttons, so nobody wonders.
    view.sample
      ? h('p', { class: 'plate-text' }, 'Sample mode never syncs. Its progress stays on this device and is kept apart from your real Progress.')
      : null,
    h(
      'p',
      { class: 'plate-text' },
      'You can use the guide without an account. Signing in saves your progress online and combines it with what is already on this device.'
    ),
    h(
      'div',
      { class: 'button-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'button button--primary',
          disabled: view.busy,
          'data-action': 'sign-in-google',
          'data-focus-key': 'sign-in-google',
        },
        'Continue with Google'
      )
      // "Continue with GitHub" is left out on purpose: GitHub sign-in is not enabled in the
      // Firebase project yet (docs/PHASE-0-CHECKLIST.md, item 6). Add the button back, with
      // data-action="sign-in-github", once it is turned on.
    ),
    h(
      'div',
      { class: 'plate-section--rule' },
      emailForm(view, { label: 'Or get a sign-in link by email', action: 'send-link', buttonText: 'Email me the link' })
    ),
  ].filter(Boolean); // replaceChildren would print a null as text
}

// The link was opened on a device that does not remember the address it was sent to.
function needsEmailParts(view) {
  return [
    h(
      'p',
      { class: 'plate-text' },
      'This sign-in link was opened on a device that does not remember the address it was sent to. Enter that address to finish signing in.'
    ),
    emailForm(view, { label: 'Your email address', action: 'finish-email', buttonText: 'Finish sign-in' }),
  ];
}

function signedInParts(view) {
  const who = view.user.email || view.user.displayName;
  const combined = view.combined;
  return [
    h(
      'div',
      {},
      h(
        'p',
        { class: 'account-line' },
        h('span', { class: 'account-dot', 'aria-hidden': 'true' }),
        h('span', {}, who ? 'Signed in as ' : 'Signed in', who ? h('strong', {}, who) : null)
      ),
      h('p', { class: 'plate-help', style: { marginTop: '6px' } }, view.syncText)
    ),
    combined
      ? h(
          'div',
          { class: 'callout' },
          h('p', { class: 'callout-title' }, 'Progress combined'),
          h(
            'p',
            { class: 'callout-text' },
            `${countText(combined.localDone, 'entry was', 'entries were')} done on this device and ${combined.cloudDone} in your account. ` +
              `${combined.totalDone} ${combined.totalDone === 1 ? 'is' : 'are'} done now. ` +
              'Anything done on either side stayed done, and nothing was removed.'
          )
        )
      : null,
    h(
      'div',
      { class: 'button-row' },
      h(
        'button',
        {
          type: 'button',
          class: 'button button--secondary',
          disabled: view.busy,
          'data-action': 'sign-out',
          'data-focus-key': 'sign-out',
        },
        'Sign out'
      ),
      h('p', { class: 'plate-help' }, 'Signing out keeps your progress on this device.')
    ),
  ];
}

// ------------------------------------------------------------------ trackers

// The Trackers page: a short hero, a row of tabs, one panel for the selected tab and a side plate.
// Built once. Returns the three elements renderTrackersBody fills.
export function renderTrackersShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Trackers'),
      h(
        'p',
        { class: 'hero-intro' },
        'Mark what you have, one type at a time. Each tab keeps its own count; the 100 percent count stays on Home.'
      )
    )
  );

  const tabs = h('div', { class: 'tk-tabs', role: 'tablist', 'aria-label': 'Trackers' });
  const main = h('div', { class: 'main-column' });
  const rail = h('aside', { class: 'plate plate--rail', 'aria-label': 'Plan and options' });
  app.replaceChildren(
    hero,
    h(
      'div',
      { class: 'frame' },
      h(
        'div',
        { class: 'content' },
        h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }),
        tabs,
        h('div', { class: 'layout' }, main, rail)
      )
    )
  );
  applySiteBackdrop(app);
  return { tabs, main, rail };
}

// view: see runTrackersPage in trackers-page.js.
export function renderTrackersBody(parts, view) {
  parts.tabs.replaceChildren(...view.tabs.map(trackerTab));
  parts.main.replaceChildren(trackerPanel(view.panel));
  parts.rail.replaceChildren(
    h(
      'div',
      { class: 'rail-section' },
      h('h2', { class: 'plate-heading' }, 'Plan with what you have'),
      h(
        'ul',
        { class: 'holding-list' },
        h(
          'li',
          { class: 'holding-item' },
          h(
            'div',
            {},
            h('a', { class: 'holding-name', href: view.rosariesHref }, 'Rosaries'),
            h('p', { class: 'holding-text' }, 'Add up what the shop entries you have not bought still cost.')
          )
        ),
        h(
          'li',
          { class: 'holding-item' },
          h(
            'div',
            {},
            h('a', { class: 'holding-name', href: view.buildsHref }, 'Pick a build'),
            h('p', { class: 'holding-text' }, 'See the Crests you own, their slots and the Tools you own for each.')
          )
        ),
        h(
          'li',
          { class: 'holding-item' },
          h(
            'div',
            {},
            h('a', { class: 'holding-name', href: view.endingsHref }, 'Endings'),
            h('p', { class: 'holding-text' }, 'See what each ending still needs and which ones close others.')
          )
        ),
        h(
          'li',
          { class: 'holding-item' },
          h(
            'div',
            {},
            // An outside site, so it opens in a new tab. The guide has no map of its own (Athos, 2026-10-22).
            h('a', { class: 'holding-name', href: MAPGENIE_URL, target: '_blank', rel: 'noopener' }, 'Map on MapGenie'),
            h('p', { class: 'holding-text' }, 'Opens the Silksong map on MapGenie in a new tab. It is another website, not part of this guide.')
          )
        )
      )
    ),
    h('div', { class: 'toggles' }, switchControl('show-all', 'Show everything, spoilers included', view.showAll)),
    h(
      'p',
      { class: 'plate-help' },
      'A bead is something you can obtain. A knot is a task: it adds nothing by itself but opens something else. Not counted means an entry is tracked here but does not add to the 100 percent count on Home.'
    )
  );
}

// One tab. Only the selected tab is in the tab order; the arrow keys move between tabs (trackers-page.js).
function trackerTab(tab) {
  let count;
  if (tab.state === 'empty') {
    count = 'Not in the guide yet';
  } else {
    count = [
      tab.state === 'complete' ? h('span', { class: 'state-dot state-dot--complete', 'aria-hidden': 'true' }) : null,
      h('span', { class: 'num' }, `${tab.done} of ${tab.total}`),
      tab.state === 'complete' ? h('span', { class: 'visually-hidden' }, ' complete') : null,
    ];
  }
  return h(
    'button',
    {
      type: 'button',
      role: 'tab',
      class: tab.state === 'complete' ? 'tk-tab is-complete' : 'tk-tab',
      id: `tab-${tab.id}`,
      'aria-selected': String(tab.selected),
      'aria-controls': 'tracker-panel',
      tabindex: tab.selected ? '0' : '-1',
      'data-action': 'select-tab',
      'data-tab': tab.id,
      'data-focus-key': `tab:${tab.id}`,
    },
    h('span', {}, tab.label),
    h('span', { class: 'tk-tab-count' }, count)
  );
}

function trackerPanel(panel) {
  const attrs = { class: 'tk-panel', role: 'tabpanel', id: 'tracker-panel', 'aria-labelledby': `tab-${panel.id}`, tabindex: '-1' };

  if (panel.empty) {
    return h(
      'section',
      attrs,
      h(
        'div',
        { class: 'plate' },
        h('h2', { class: 'plate-heading' }, 'Not in the guide yet'),
        h('p', { class: 'plate-text' }, 'Its entries ship in a later batch. Nothing here changes your totals until they do.')
      )
    );
  }

  const complete = panel.state === 'complete';
  let stateLine = null;
  if (complete) {
    stateLine = h('span', { class: 'tk-state' }, h('span', { class: 'state-dot state-dot--complete', 'aria-hidden': 'true' }), 'Complete');
  } else if (panel.state === 'nothing') {
    stateLine = h('span', { class: 'tk-state' }, 'Nothing marked yet');
  }

  // A finished tab is bronze whatever it holds. Otherwise the bar is silk when something here counts toward
  // 100 percent, and quiet (ash) when nothing does.
  const kind = complete || panel.hasCounted ? 'collectibles' : 'tasks';

  return h(
    'section',
    attrs,
    h('div', { class: 'tk-panel-head' }, h('h2', { class: 'tk-panel-title' }, panel.label), stateLine),
    h(
      'div',
      { class: 'tk-summary' },
      countBlock(kind, 'Done', { done: panel.done, total: panel.total }, { needle: !complete, complete })
    ),
    h('p', { class: 'tk-note' }, panel.note),
    ...panel.groups.map(trackerGroup)
  );
}

// One group of a tab: an optional sub-heading, then its entries on the thread. Each group is its own list,
// so a screen reader hears the list under the right heading.
function trackerGroup(group) {
  return h(
    'div',
    { class: 'tk-group' },
    group.heading ? h('h3', { class: 'tk-group-title' }, group.heading) : null,
    h('ol', { class: 'entries tk-list' }, ...group.rows.map(trackerRow), group.hiddenCount ? trackerHiddenRow(group) : null)
  );
}

// One entry on the thread. The Region name links to its page (T31, as on the Route), so there is no
// separate "Open region" link.
function trackerRow(entry) {
  const needsId = `needs-${entry.id}`;
  const threadClasses = ['entry-thread'];
  if (entry.done) threadClasses.push('is-clear');
  if (!entry.available) threadClasses.push('is-blocked');

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'entry-mark',
      'aria-pressed': String(entry.done),
      'aria-label': entry.name,
      'aria-describedby': entry.needs ? needsId : null,
      'data-action': 'toggle-done',
      'data-id': entry.id,
      'data-focus-key': `done:${entry.id}`,
    },
    h('span', { class: markClasses(entry) })
  );

  return h(
    'li',
    { class: entry.done ? 'entry is-done' : 'entry' },
    h('div', { class: 'entry-rail' }, h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }), toggle),
    h(
      'div',
      { class: 'entry-body' },
      h('div', { class: 'entry-head' }, h('span', { class: 'entry-name' }, entryIcon(entry), entry.name)),
      h(
        'div',
        { class: 'entry-meta' },
        h('span', {}, typeLabel(entry.type)),
        h('a', { class: 'region-link', href: entry.regionHref }, entry.regionName),
        entry.area ? h('span', {}, entry.area) : null,
        entry.closed ? h('span', { class: 'flag-missable' }, 'Closed on this run') : null,
        entry.choice ? h('span', { class: 'flag-missable' }, choiceFlag(entry.choice)) : null,
        entry.uncounted ? h('span', { class: 'flag-uncounted' }, 'Not counted') : null,
        sourceLink(entry)
      ),
      // What it does, then where and how to get it (the Crest evolutions and Tools carry an `effect`).
      entry.effect ? h('p', { class: 'entry-how' }, entry.effect) : null,
      entry.effect && entry.how ? h('p', { class: 'entry-how' }, entry.how) : null,
      entry.needs ? h('p', { id: needsId, class: 'entry-needs is-missing' }, entry.needs) : null,
      goalActions(entry)
    )
  );
}

// Entries in Regions the player has not visited: a count, no names (the spoiler rule of the Region page).
function trackerHiddenRow(group) {
  const text = `${pluralEntries(group.hiddenCount)} hidden until you visit ${group.hiddenRegions === 1 ? 'its region' : 'their regions'}.`;
  return h(
    'li',
    { class: 'entry entry--hidden' },
    h(
      'div',
      { class: 'entry-rail' },
      h('span', { class: 'entry-thread', 'aria-hidden': 'true' }),
      h('span', { class: 'mark mark--bead mark--static mark--region', 'aria-hidden': 'true' })
    ),
    h('div', { class: 'entry-body' }, h('p', { class: 'entry-note' }, text))
  );
}

// ------------------------------------------------------------------ rosaries

// "3,350". A fixed locale, so the page reads the same on every device.
export function formatRosaries(n) {
  return n.toLocaleString('en-US');
}

// "500 Rosaries", "1 Rosary".
export function rosaryText(n) {
  return `${formatRosaries(n)} ${n === 1 ? 'Rosary' : 'Rosaries'}`;
}

// The Rosaries page: a short hero and the layout renderRosariesBody fills. Built once.
export function renderRosariesShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Rosaries'),
      h('p', { class: 'hero-intro' }, 'Tick the shop entries you have bought. The page adds up what the rest still costs.')
    )
  );

  const layout = h('div', { class: 'layout layout--route' });
  app.replaceChildren(
    hero,
    h('div', { class: 'frame' }, h('div', { class: 'content' }, h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }), layout))
  );
  applySiteBackdrop(app);
  return layout;
}

// view: see runRosariesPage in rosaries-page.js. The rail is first in the document, as on the Route page, so
// the total comes before the list; CSS puts it on the right on a wide screen.
export function renderRosariesBody(layout, view) {
  if (view.empty) {
    layout.className = 'layout layout--side-only';
    layout.replaceChildren(
      h(
        'aside',
        { class: 'plate' },
        h('h2', { class: 'plate-heading' }, 'Not in the guide yet'),
        h('p', { class: 'plate-text' }, 'Shop entries and their prices ship in a later batch. Until then there is nothing to add up.'),
        h('p', {}, h('a', { href: view.trackersHref }, 'Back to all trackers'))
      )
    );
    return;
  }
  layout.className = 'layout layout--route';
  layout.replaceChildren(rosariesRail(view), rosariesMain(view));
}

function rosariesRail(view) {
  return h(
    'aside',
    { class: 'plate plate--rail route-rail', 'aria-labelledby': 'need-heading' },
    h(
      'div',
      { class: 'rail-section' },
      h('h2', { class: 'plate-heading', id: 'need-heading' }, 'Still needed'),
      h(
        'div',
        {},
        h('p', { class: view.need === 0 ? 'tk-need tk-need-zero' : 'tk-need' }, h('span', { class: 'num' }, formatRosaries(view.need))),
        h('p', { class: 'tk-need-label' }, view.needLabel)
      ),
      countBlock('collectibles', 'Bought', view.bought, { needle: !view.complete, complete: view.complete }),
      h(
        'p',
        { class: 'plate-help' },
        'The total follows what you tick and is worked out from the prices. You never type it. It counts entries you cannot buy yet too.'
      )
    ),
    h('div', { class: 'toggles' }, switchControl('show-all', 'Show everything, spoilers included', view.showAll))
  );
}

function rosariesMain(view) {
  return h(
    'div',
    { class: 'main-column' },
    nextToBuy(view),
    h('h2', { class: 'list-heading list-heading--spaced' }, 'Shops by region'),
    ...view.groups.map((group, i) => rosariesGroup(group, i === view.groups.length - 1)),
    h(
      'p',
      { class: 'route-legend plate-help' },
      'Tick an entry when you buy it. A bead is a Collectible and a knot is a Task. Entries marked Not counted are tracked here but do not add to the 100 percent count on Home.'
    )
  );
}

// The plate above the list. With something to buy it names the entry and has its own button, so the next
// purchase is one press away; otherwise it says why there is nothing to buy.
function nextToBuy(view) {
  const next = view.next;
  if (next) {
    return h(
      'section',
      { class: 'next-plate tk-next', 'aria-labelledby': 'next-buy-heading' },
      h('p', { class: 'next-label' }, 'Next to buy'),
      h('h2', { class: 'next-name', id: 'next-buy-heading' }, next.name),
      h(
        'div',
        { class: 'entry-meta next-meta' },
        h('span', {}, typeLabel(next.type)),
        h('span', {}, next.regionName),
        next.uncounted ? h('span', { class: 'flag-uncounted' }, 'Not counted') : null,
        sourceLink(next)
      ),
      h('p', { class: 'tk-price-line' }, `${rosaryText(next.price)}. Buying it leaves ${formatRosaries(next.leaves)} still needed.`),
      h('p', { class: 'next-how' }, 'The first shop entry in route order that you can buy now and have not bought.'),
      h(
        'div',
        { class: 'next-actions' },
        h(
          'button',
          {
            type: 'button',
            class: 'button button--secondary',
            'data-action': 'toggle-done',
            'data-id': next.id,
            'data-focus-key': 'next-buy',
          },
          'Mark as bought'
        ),
        h('a', { href: next.regionHref }, `Open ${next.regionName}`)
      )
    );
  }

  if (view.complete) {
    return h(
      'section',
      { class: 'tk-done-plate', 'aria-labelledby': 'next-buy-heading' },
      h('p', { class: 'next-label' }, 'Next to buy'),
      h('h2', { class: 'next-name', id: 'next-buy-heading', tabindex: '-1' }, 'Nothing left to buy'),
      h('p', { class: 'next-how' }, 'Every shop entry in the guide is marked as bought.')
    );
  }

  // Entries are left, but each one needs something else first.
  return h(
    'section',
    { class: 'next-plate tk-next', 'aria-labelledby': 'next-buy-heading' },
    h('p', { class: 'next-label' }, 'Next to buy'),
    h('h2', { class: 'next-name', id: 'next-buy-heading', tabindex: '-1' }, 'Nothing you can buy yet'),
    h('p', { class: 'next-how' }, 'Every shop entry that is left needs something else first. The entries below say what.')
  );
}

function rosariesGroup(group, isLast) {
  const headingId = `shop-${group.id}`;
  const hidden = group.hiddenNote
    ? h(
        'li',
        { class: 'entry entry--hidden' },
        h(
          'div',
          { class: 'entry-rail' },
          h('span', { class: 'entry-thread', 'aria-hidden': 'true' }),
          h('span', { class: 'mark mark--bead mark--static mark--region', 'aria-hidden': 'true' })
        ),
        h('div', { class: 'entry-body' }, h('p', { class: 'entry-note' }, group.hiddenNote))
      )
    : null;

  return h(
    'section',
    { class: isLast ? 'route-group tk-group is-last' : 'route-group tk-group', 'aria-labelledby': headingId },
    h(
      'div',
      { class: 'route-head' },
      h('div', { class: 'entry-rail' }, h('span', { class: 'entry-thread', 'aria-hidden': 'true' })),
      h(
        'div',
        { class: 'route-head-body' },
        h('h3', { class: 'route-name', id: headingId }, h('a', { href: group.href }, group.name)),
        h('span', { class: 'route-meta' }, h('span', { class: 'num' }, group.meta))
      )
    ),
    h('ol', { class: 'entries' }, ...group.rows.map(rosaryRow), hidden)
  );
}

// One shop entry: name and price on the first line, then type, flags and what it needs.
function rosaryRow(entry) {
  const needsId = `needs-${entry.id}`;
  const threadClasses = ['entry-thread'];
  if (entry.done) threadClasses.push('is-clear');
  if (!entry.available) threadClasses.push('is-blocked');

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'entry-mark',
      'aria-pressed': String(entry.done),
      'aria-label': entry.name,
      'aria-describedby': entry.needs ? needsId : null,
      'data-action': 'toggle-done',
      'data-id': entry.id,
      'data-focus-key': `done:${entry.id}`,
    },
    h('span', { class: markClasses(entry) })
  );

  return h(
    'li',
    { class: entry.done ? 'entry is-done' : 'entry' },
    h('div', { class: 'entry-rail' }, h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }), toggle),
    h(
      'div',
      { class: 'entry-body' },
      h('div', { class: 'entry-head tk-head' }, h('span', { class: 'entry-name' }, entryIcon(entry), entry.name), h('span', { class: 'tk-price num' }, rosaryText(entry.price))),
      h(
        'div',
        { class: 'entry-meta' },
        h('span', {}, typeLabel(entry.type)),
        entry.uncounted ? h('span', { class: 'flag-uncounted' }, 'Not counted') : null,
        entry.done ? h('span', { class: 'flag-done' }, 'Bought') : null,
        sourceLink(entry)
      ),
      entry.needs ? h('p', { id: needsId, class: 'entry-needs is-missing' }, entry.needs) : null,
      goalActions(entry)
    )
  );
}

// ------------------------------------------------------------------ builds

// The Build picker: a short hero and the layout renderBuildsBody fills. Built once. Returns the two elements
// renderBuildsBody changes (the hero's intro line differs when no Crest is owned).
export function renderBuildsShell(app) {
  const intro = h('p', { class: 'hero-intro' });
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h('div', { class: 'frame' }, h('h1', { class: 'hero-title' }, 'Builds'), intro)
  );

  const layout = h('div', { class: 'layout layout--route' });
  app.replaceChildren(
    hero,
    h('div', { class: 'frame' }, h('div', { class: 'content' }, h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }), layout))
  );
  applySiteBackdrop(app);
  return { layout, intro };
}

// view: see runBuildsPage in builds-page.js. Like the Rosaries page, the rail (the Crest list) comes first in
// the document, so a keyboard or screen reader user chooses the Crest before reading its slots; CSS puts it on
// the right on a wide screen.
export function renderBuildsBody(parts, view) {
  parts.intro.textContent = view.intro;

  if (view.noCrest) {
    parts.layout.className = 'layout layout--route';
    parts.layout.replaceChildren(
      h(
        'div',
        { class: 'main-column' },
        h(
          'section',
          { class: 'plate bd-empty', 'aria-labelledby': 'bd-empty-heading' },
          h('h2', { class: 'plate-heading', id: 'bd-empty-heading' }, 'You do not own a Crest yet'),
          h('p', { class: 'plate-text' }, 'Mark a Crest as done in the Crests tracker. It then appears here with its slots and the Tools you own that could go in each.'),
          h('p', {}, h('a', { class: 'button button--primary', href: view.trackersHref }, 'Open the Crests tracker'))
        )
      )
    );
    return;
  }

  parts.layout.className = 'layout layout--route';
  parts.layout.replaceChildren(buildsRail(view), buildsMain(view.crest));
}

function buildsRail(view) {
  return h(
    'aside',
    { class: 'plate plate--rail route-rail', 'aria-label': 'Your Crests' },
    h(
      'div',
      { class: 'rail-section' },
      h('h2', { class: 'plate-heading' }, 'Your Crests'),
      h(
        'fieldset',
        { class: 'bd-fieldset' },
        h('legend', { class: 'visually-hidden' }, 'Choose a Crest'),
        h('ul', { class: 'tk-crests' }, ...view.crests.map(crestChoice))
      )
    ),
    h(
      'div',
      { class: 'rail-section' },
      h('p', { class: 'tk-rail-text' }, 'Tools and Silk Skills you own: ', h('strong', {}, String(view.ownedCount)), '. Each slot lists only what you have marked as done.'),
      h('p', { class: 'tk-rail-text' }, 'Each slot lists the Tools and Silk Skills you own that the guide says fit it.'),
      h('p', { class: 'tk-rail-text' }, h('a', { href: view.trackersHref }, 'Open the Crests tracker'))
    )
  );
}

function crestChoice(crest) {
  const id = `crest-${crest.id}`;
  return h(
    'li',
    { class: 'tk-crest' },
    h('input', { type: 'radio', name: 'crest', id, value: crest.id, checked: crest.selected, 'data-action': 'pick-crest', 'data-focus-key': `crest:${crest.id}` }),
    h(
      'label',
      { for: id },
      h('span', { class: 'tk-crest-dot', 'aria-hidden': 'true' }),
      h(
        'span',
        {},
        h('span', { class: 'tk-crest-name' }, crest.name),
        h('span', { class: 'tk-crest-sub num' }, crest.sub),
        crest.saved ? h('span', { class: 'tk-crest-sub' }, 'Build saved') : null
      )
    )
  );
}

function buildsMain(crest) {
  const head = [
    h('h2', { class: 'tk-crest-title', id: 'crest-title', tabindex: '-1' }, crest.name),
    crest.meta ? h('p', { class: 'tk-crest-meta num' }, crest.meta) : null,
  ];

  if (crest.layoutUnknown) {
    return h(
      'div',
      { class: 'main-column' },
      h(
        'section',
        { 'aria-labelledby': 'crest-title' },
        ...head,
        h(
          'div',
          { class: 'plate bd-unknown' },
          h('h3', { class: 'plate-subheading' }, 'Not in the guide yet'),
          h('p', { class: 'plate-text' }, 'The slots for this Crest are not in the guide yet, so there is nothing to fill. You can still mark the Crest as done in the Crests tracker.')
        )
      )
    );
  }

  return h(
    'div',
    { class: 'main-column' },
    h(
      'section',
      { 'aria-labelledby': 'crest-title' },
      ...head,
      h('div', { class: 'bd-stack' }, openedSlots(crest.opened)),
      h('h2', { class: 'list-heading list-heading--spaced' }, 'Your Build'),
      h('div', { class: 'bd-stack' }, saveBar(crest.bar), crest.problems ? problemsCallout(crest.problems) : null),
      h('div', { class: 'tk-slots' }, ...crest.colours.map((colour, i) => slotSection(colour, i === crest.colours.length - 1)))
    )
  );
}

// ---- opened slots

function openedSlots(opened) {
  const intro = h('p', { class: 'plate-text' }, 'Set how many extra slots you have opened on this Crest in the game, so the picker matches. Each colour has the limit the guide lists.');
  if (!opened.limitKnown) {
    return h(
      'div',
      { class: 'plate bd-opened' },
      h('h3', { class: 'plate-subheading' }, 'Opened slots'),
      h('p', { class: 'plate-text' }, 'How many extra slots this Crest can open is not in the guide yet, so the page does not count opened slots for it.')
    );
  }
  return h(
    'div',
    { class: 'plate bd-opened' },
    h('h3', { class: 'plate-subheading' }, 'Opened slots'),
    intro,
    h('div', { class: 'os-grid' }, ...opened.rows.map(openedRow))
  );
}

function openedRow(row) {
  const nameId = `os-${row.colour}`;
  let control;
  if (row.stepper) {
    control = h(
      'div',
      { class: 'os-control', role: 'group', 'aria-labelledby': nameId },
      h(
        'button',
        {
          type: 'button',
          class: 'os-btn',
          'aria-label': `Open one fewer ${row.colour} slot`,
          disabled: !row.canDown,
          'data-action': 'step',
          'data-colour': row.colour,
          'data-dir': 'down',
          'data-focus-key': `step:${row.colour}:down`,
        },
        h('span', { 'aria-hidden': 'true' }, '−')
      ),
      h('output', { class: 'os-value num', for: nameId }, String(row.opened)),
      h(
        'button',
        {
          type: 'button',
          class: 'os-btn',
          'aria-label': `Open one more ${row.colour} slot`,
          disabled: !row.canUp,
          'data-action': 'step',
          'data-colour': row.colour,
          'data-dir': 'up',
          'data-focus-key': `step:${row.colour}:up`,
        },
        h('span', { 'aria-hidden': 'true' }, '+')
      )
    );
  } else {
    control = h('div', { class: 'os-control os-control--none', 'aria-hidden': 'true' }, '–');
  }
  return h(
    'div',
    { class: 'os-row' },
    h('span', { class: 'os-name', id: nameId }, row.label),
    control,
    h('p', { class: 'os-note' }, h('span', {}, row.note), ' ', h('span', { class: 'num' }, row.count))
  );
}

// ---- the save bar

// Three looks (docs/design/trackers/addendum-builds-*.html). The status line is not a live region of its own: the
// page script announces every change through #announcer, because this element is replaced on every render and a
// replaced live region is not reliably read out.
function saveBar(bar) {
  const dot = bar.state === 'saved' ? 'bd-dot bd-dot--saved' : 'bd-dot bd-dot--open';
  const buttons = [
    h(
      'button',
      { type: 'button', class: 'button button--primary', disabled: !bar.canSave, 'data-action': 'save', 'data-focus-key': 'save' },
      'Save this Build'
    ),
  ];
  if (bar.canUndo) {
    buttons.push(h('button', { type: 'button', class: 'button button--secondary', 'data-action': 'undo', 'data-focus-key': 'undo' }, 'Undo changes'));
  }
  if (bar.canRemove) {
    buttons.push(h('button', { type: 'button', class: 'button button--secondary', 'data-action': 'remove', 'data-focus-key': 'remove' }, 'Remove saved Build'));
  }
  return h(
    'div',
    { class: `bd-bar is-${bar.state}` },
    h(
      'p',
      { class: 'bd-status', id: 'bd-status', tabindex: '-1', 'data-focus-key': 'status' },
      h('span', { class: dot, 'aria-hidden': 'true' }),
      h('span', {}, h('strong', {}, bar.strong), ` ${bar.text}`)
    ),
    h('div', { class: 'button-row' }, ...buttons)
  );
}

function problemsCallout(problems) {
  return h(
    'div',
    { class: 'callout bd-problems', role: 'group', 'aria-labelledby': 'bd-problems-title' },
    h('p', { class: 'callout-title', id: 'bd-problems-title' }, problems.title),
    h('p', { class: 'callout-text' }, problems.text)
  );
}

// ---- the slots

function slotSection(colour, isLast) {
  const headingId = `slot-${colour.colour}`;
  return h(
    'section',
    { class: isLast ? 'route-group tk-slot is-last' : 'route-group tk-slot', 'aria-labelledby': headingId },
    h(
      'div',
      { class: 'route-head' },
      h('div', { class: 'entry-rail' }, h('span', { class: 'entry-thread', 'aria-hidden': 'true' })),
      h(
        'div',
        { class: 'route-head-body' },
        h('h3', { class: 'tk-slot-name', id: headingId }, colour.title),
        h('span', { class: 'tk-slot-meta num' }, colour.meta)
      )
    ),
    h('ol', { class: 'entries' }, ...colour.rows.map(slotRow))
  );
}

function slotRow(row) {
  const threadClasses = ['entry-thread'];
  const markParts = ['mark', 'mark--bead', 'mark--static'];
  if (row.problem) {
    threadClasses.push('is-blocked');
    markParts.push('is-blocked');
  } else if (row.filled) {
    threadClasses.push('is-clear');
    markParts.push('is-done');
  }
  const rail = h(
    'div',
    { class: 'entry-rail' },
    h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }),
    h('span', { class: markParts.join(' '), 'aria-hidden': 'true' })
  );

  const problemId = `prob-${row.key}`;
  const problem = row.problem ? h('p', { id: problemId, class: 'entry-needs is-missing' }, row.problem) : null;

  // A saved id that has no slot any more: no select, its name, a tag and a way to take it out.
  if (row.overflow) {
    const labelId = `lab-${row.key}`;
    return h(
      'li',
      { class: 'entry' },
      rail,
      h(
        'div',
        { class: 'entry-body' },
        h('p', { class: 'bd-label', id: labelId }, row.name, h('span', { class: 'bd-tag' }, 'No slot for it')),
        problem,
        h(
          'div',
          { class: 'bd-inline' },
          h(
            'button',
            {
              type: 'button',
              class: 'button button--secondary button--small',
              'aria-describedby': labelId,
              'data-action': 'take-out',
              'data-colour': row.colour,
              'data-id': row.id,
              'data-focus-key': `out:${row.colour}:${row.id}`,
            },
            'Take out of this Build'
          )
        )
      )
    );
  }

  const selectId = `slot-${row.key}`;
  const select = h(
    'select',
    {
      id: selectId,
      'aria-describedby': row.problem ? problemId : null,
      'aria-invalid': row.problem ? 'true' : null,
      'data-action': 'pick-slot',
      'data-colour': row.colour,
      'data-index': row.index,
      'data-focus-key': `slot:${row.colour}:${row.index}`,
    },
    ...row.options.map((option) => h('option', { value: option.value, selected: option.selected, disabled: option.disabled }, option.label))
  );

  const item = row.item;
  return h(
    'li',
    { class: 'entry' },
    rail,
    h(
      'div',
      { class: 'entry-body' },
      h('label', { class: 'bd-label', for: selectId }, row.label),
      h('div', { class: 'bd-select' }, select),
      problem,
      item ? h('div', { class: 'entry-meta' }, h('span', {}, typeLabel(item.type)), sourceLink(item)) : null,
      item && item.effect ? h('p', { class: 'entry-how' }, item.effect) : null
    )
  );
}

// ------------------------------------------------------------------- endings

// The Endings page: a short hero and the layout renderEndingsBody fills. Built once.
export function renderEndingsShell(app) {
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h(
      'div',
      { class: 'frame' },
      h('h1', { class: 'hero-title' }, 'Endings'),
      h('p', { class: 'hero-intro' }, 'What each ending still needs, and which ones close others for good.')
    )
  );
  const layout = h('div', { class: 'layout layout--route' });
  app.replaceChildren(
    hero,
    h('div', { class: 'frame' }, h('div', { class: 'content' }, h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' }), layout))
  );
  applySiteBackdrop(app);
  return layout;
}

// view: see runEndingsPage in endings-page.js. The rail is first in the document, as on the Route page.
export function renderEndingsBody(layout, view) {
  if (view.endings.length === 0) {
    layout.className = 'layout layout--side-only';
    layout.replaceChildren(
      h('aside', { class: 'plate' }, h('h2', { class: 'plate-heading' }, 'Not in the guide yet'), h('p', { class: 'plate-text' }, 'The endings ship in a later batch.'))
    );
    return;
  }
  layout.replaceChildren(
    h(
      'aside',
      { class: 'plate plate--rail route-rail', 'aria-labelledby': 'endings-rail-heading' },
      h('h2', { class: 'plate-heading', id: 'endings-rail-heading' }, 'On this run'),
      countBlock('collectibles', 'Endings reached', view.count, { complete: view.count.done === view.count.total }),
      h('div', { class: 'toggles' }, switchControl('show-all', 'Show everything, spoilers included', view.showAll)),
      h('p', { class: 'plate-help' }, 'An ending counts as reached when everything under it is marked done. The page follows your marks: undo one and the ending opens again.')
    ),
    h('div', { class: 'main-column route-list' }, ...view.endings.map((ending, i) => endingGroup(ending, i === view.endings.length - 1)))
  );
}

// One Ending on the thread: its name (or its number while hidden), where it stands, what it closes, and its
// conditions as ordinary entry rows, so they can be ticked or made the Goal here.
function endingGroup(ending, isLast) {
  const headingId = `ending-${ending.id}`;
  const rows = ending.shown
    ? ending.rows.map((row) => entryRow(row))
    : [
        h(
          'li',
          { class: 'entry entry--hidden' },
          h(
            'div',
            { class: 'entry-rail' },
            h('span', { class: 'entry-thread', 'aria-hidden': 'true' }),
            h('span', { class: 'mark mark--knot mark--static mark--region', 'aria-hidden': 'true' })
          ),
          h('div', { class: 'entry-body' }, h('p', { class: 'entry-note' }, 'Its name and last step stay hidden until you visit the region it happens in.'))
        ),
      ];
  return h(
    'section',
    { class: isLast ? 'route-group is-last' : 'route-group', 'aria-labelledby': headingId },
    h(
      'div',
      { class: 'route-head' },
      h('div', { class: 'entry-rail' }, h('span', { class: 'entry-thread', 'aria-hidden': 'true' })),
      h(
        'div',
        { class: 'route-head-body' },
        h('h2', { class: 'route-name', id: headingId }, ending.title),
        h('span', { class: `route-meta ending-state ending-state--${ending.state}` }, ending.stateText),
        ending.warning ? h('p', { class: 'ending-warning' }, ending.warning) : null,
        ending.shown ? h('p', { class: 'ending-source entry-meta' }, sourceLink({ name: ending.title, source: ending.source })) : null
      )
    ),
    h('ol', { class: 'entries' }, ...rows)
  );
}

// ---------------------------------------------------------------------- goal

// The Goal page (<body data-page="goal">, docs/CONTRACTS.md section 5). Built once; renderGoalBody fills it.
// Returns { intro, thread, layout }: the hero's intro line and the start thread are kept so a tick does not
// replay the thread, and layout is the part that is replaced.
export function renderGoalShell(app) {
  const intro = h('p', { class: 'hero-intro' });
  const hero = h(
    'section',
    { class: 'hero hero--short' },
    h('div', { class: 'hero-shade' }),
    h('div', { class: 'hero-shade hero-shade--title' }),
    h('div', { class: 'frame' }, h('h1', { class: 'hero-title' }, 'Your goal'), intro)
  );
  const thread = h('div', { class: 'start-thread start-thread--short', 'aria-hidden': 'true' });
  const layout = h('div', {});
  app.replaceChildren(hero, h('div', { class: 'frame' }, h('div', { class: 'content' }, thread, layout)));
  applySiteBackdrop(app);
  return { intro, thread, layout };
}

// view.mode is 'list' | 'none' | 'done' | 'retired'; see runGoalPage in goal-page.js for the fields.
export function renderGoalBody(parts, view) {
  const list = view.mode === 'list';
  parts.intro.textContent = list
    ? 'Everything it still needs, in route order, with the goal last.'
    : 'Pick one entry and see everything it still needs.';
  // No list to lead into, so no start thread on the message pages.
  parts.thread.hidden = !list;
  parts.layout.className = list ? 'layout layout--route' : '';
  if (view.mode === 'list') parts.layout.replaceChildren(goalRail(view), goalListColumn(view));
  else if (view.mode === 'done') parts.layout.replaceChildren(goalDoneMessage(view));
  else if (view.mode === 'closed') parts.layout.replaceChildren(goalClosedMessage(view));
  else if (view.mode === 'retired') parts.layout.replaceChildren(goalRetiredMessage(view));
  else parts.layout.replaceChildren(goalNoneMessage(view));
}

const GOAL_DEVICE_HELP = 'Your goal is kept on this device only. It is not in the backup file.';

function regionLink(href, name) {
  return h('span', {}, h('a', { class: 'region-link', href }, name));
}

function clearGoalButton(primary) {
  return h(
    'button',
    {
      type: 'button',
      class: primary ? 'button button--primary' : 'button button--secondary',
      'data-action': 'clear-goal',
      'data-focus-key': 'clear-goal',
    },
    'Clear my goal'
  );
}

function goalRail(view) {
  const goal = view.goal;
  return h(
    'aside',
    { class: 'plate plate--rail route-rail', 'aria-labelledby': 'goal-heading' },
    h(
      'div',
      { class: 'rail-section' },
      h('h2', { class: 'plate-heading', id: 'goal-heading' }, 'Your goal'),
      h('p', { class: 'goal-rail-name' }, goal.name),
      h('div', { class: 'entry-meta goal-rail-meta' }, h('span', {}, typeLabel(goal.type)), regionLink(goal.regionHref, goal.regionName)),
      // Not a live region: goal-page.js announces the new count once after a tick.
      h(
        'p',
        { class: 'goal-count' },
        h('span', { class: 'goal-count-num num' }, String(view.rows.length)),
        h(
          'span',
          { class: 'goal-count-label' },
          'left, the goal included. ',
          view.availableCount > 0 ? h('strong', {}, `${view.availableCount} available now.`) : null
        )
      ),
      h('div', { class: 'goal-rail-actions' }, clearGoalButton(false)),
      h('p', { class: 'plate-help' }, 'Every row is shown in full, spoilers included, because you chose this goal.'),
      h('p', { class: 'plate-help' }, GOAL_DEVICE_HELP)
    )
  );
}

function goalListColumn(view) {
  return h(
    'div',
    { class: 'main-column' },
    h('h2', { class: 'visually-hidden' }, 'What it still needs'),
    h('ol', { class: 'entries goal-list' }, ...view.rows.flatMap((row) => (row.choice ? [choiceRow(row.choice), goalRow(row)] : [goalRow(row)]))),
    h(
      'p',
      { class: 'route-legend plate-help' },
      'Tick a row when you finish it and it leaves the list. A bead is a collectible and a knot is a task. A dashed thread means something is still missing.'
    )
  );
}

// One row of the Goal's list. Rows here are the Goal's requirements, so they carry no "Make this my goal"
// control; the Goal's own row (the last) says "Your goal" in words. entry = a row of view.rows.
function goalRow(entry) {
  const needsId = `needs-${entry.id}`;
  const threadClasses = ['entry-thread'];
  if (!entry.available) threadClasses.push('is-blocked');

  const toggle = h(
    'button',
    {
      type: 'button',
      class: 'entry-mark',
      'aria-pressed': 'false', // a done row has left the list, so every row here is not done
      'aria-label': entry.name,
      'aria-describedby': entry.needs ? needsId : null,
      'data-action': 'toggle-done',
      'data-id': entry.id,
      'data-focus-key': `done:${entry.id}`,
    },
    h('span', { class: markClasses({ kind: entry.kind, done: false, available: entry.available, isNext: entry.isNext }) })
  );

  return h(
    'li',
    { class: entry.isNext ? 'entry entry--next' : 'entry' },
    h('div', { class: 'entry-rail' }, h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }), toggle),
    h(
      'div',
      { class: 'entry-body' },
      h(
        'div',
        { class: 'entry-head' },
        h('span', { class: 'entry-name' }, entryIcon(entry), entry.name),
        entry.onRoute === false ? h('span', { class: 'entry-step' }, 'Not on the route') : h('span', { class: 'entry-step num' }, `Step ${entry.step}`)
      ),
      h(
        'div',
        { class: 'entry-meta' },
        h('span', {}, typeLabel(entry.type)),
        regionLink(entry.regionHref, entry.regionName),
        entry.area ? h('span', {}, entry.area) : null,
        entry.missable ? h('span', { class: 'flag-missable' }, 'Can be missed') : null,
        entry.available ? h('span', { class: 'flag-next' }, 'Available now') : null,
        entry.isGoal ? h('span', { class: 'flag-goal' }, 'Your goal') : null,
        sourceLink(entry)
      ),
      h('p', { class: 'entry-how' }, entry.how),
      entry.missable && entry.missableNote ? h('p', { class: 'entry-needs' }, entry.missableNote) : null,
      entry.needs ? h('p', { id: needsId, class: 'entry-needs is-missing' }, entry.needs) : null
    )
  );
}

function goalNoneMessage(view) {
  return h(
    'section',
    { class: 'plate goal-message', 'aria-labelledby': 'goal-heading' },
    h('h2', { class: 'goal-message-title', id: 'goal-heading', tabindex: '-1' }, 'You have no goal yet'),
    h(
      'p',
      { class: 'goal-message-text' },
      'Choose an entry with Make this my goal on the route, on a region page or in a tracker. This page then lists everything it still needs, in route order.'
    ),
    h('p', { class: 'next-actions' }, h('a', { href: view.routeHref }, 'Open the route'), h('a', { href: view.trackersHref }, 'Open the trackers'))
  );
}

function goalDoneMessage(view) {
  const goal = view.goal;
  return h(
    'section',
    { class: 'plate goal-message goal-message--done', 'aria-labelledby': 'goal-heading' },
    h('p', { class: 'goal-message-label' }, 'Done'),
    h('h2', { class: 'goal-message-title', id: 'goal-heading', tabindex: '-1' }, goal.name),
    h('div', { class: 'entry-meta goal-rail-meta' }, h('span', {}, typeLabel(goal.type)), regionLink(goal.regionHref, goal.regionName)),
    h('p', { class: 'goal-message-text' }, 'You marked your goal as done. Clear it, then choose another from the route, a region page or a tracker.'),
    h('div', { class: 'goal-rail-actions' }, clearGoalButton(true), h('a', { href: view.routeHref }, 'Open the route')),
    h('p', { class: 'plate-help' }, GOAL_DEVICE_HELP)
  );
}

// An Ending the player reached took the Goal away for this Run (js/endings.js).
function goalClosedMessage(view) {
  const goal = view.goal;
  return h(
    'section',
    { class: 'plate goal-message', 'aria-labelledby': 'goal-heading' },
    h('p', { class: 'goal-message-label' }, 'Closed on this run'),
    h('h2', { class: 'goal-message-title', id: 'goal-heading', tabindex: '-1' }, goal.name),
    h('div', { class: 'entry-meta goal-rail-meta' }, h('span', {}, typeLabel(goal.type)), regionLink(goal.regionHref, goal.regionName)),
    h('p', { class: 'goal-message-text' }, 'An ending you reached closed this for good. Clear it, then choose another from the route, a region page or a tracker.'),
    h('div', { class: 'goal-rail-actions' }, clearGoalButton(true), h('a', { href: view.endingsHref }, 'See the endings')),
    h('p', { class: 'plate-help' }, GOAL_DEVICE_HELP)
  );
}

// The stored id is not in the guide any more. It is only an id (a slug the player never saw), so the page
// does not name it.
function goalRetiredMessage(view) {
  return h(
    'section',
    { class: 'plate goal-message', 'aria-labelledby': 'goal-heading' },
    h('h2', { class: 'goal-message-title', id: 'goal-heading', tabindex: '-1' }, 'Your goal is no longer in the guide'),
    h(
      'p',
      { class: 'goal-message-text' },
      'The entry you chose was removed or replaced when the guide was updated, so there is nothing to list. Clear it, then choose another entry.'
    ),
    h('div', { class: 'goal-rail-actions' }, clearGoalButton(true), h('a', { href: view.routeHref }, 'Open the route')),
    h('p', { class: 'plate-help' }, GOAL_DEVICE_HELP)
  );
}

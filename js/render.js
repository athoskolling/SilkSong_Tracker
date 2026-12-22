// render.js: builds the pages' DOM (Region, Home, Route, Account) from plain "view" objects made in main.js.
// It never reads Progress, never calls requirements.js and never fetches: main.js does that and hands
// over finished facts (done, available, next, needs text...). Text from data goes in through
// textContent only, never innerHTML.

import { iconUrl, withIconFallback } from './icons.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// -------------------------------------------------------------------- worlds

// Puts the whole page in a Region's colours (css/base.css, "The colour worlds"). An id with no world of its own
// keeps the default one.
export function setWorld(id) {
  document.documentElement.dataset.world = id || 'default';
}

// ------------------------------------------------------------------ backdrop

// The picture at the top of every page that is not a Region (DESIGN.md section 6, IMAGES.md). Original artwork
// drawn for this guide (tools/make-backgrounds.mjs), one SVG per page in img/backdrop/. A Region page shows its
// own picture instead (renderShell below), and Home shows the Regions themselves.
const BACKDROP_CREDIT = 'Original artwork drawn for this guide.';
const SITE_BACKDROPS = {
  route: 'img/backdrop/route.svg',
  trackers: 'img/backdrop/trackers.svg',
  rosaries: 'img/backdrop/rosaries.svg',
  builds: 'img/backdrop/builds.svg',
  goal: 'img/backdrop/goal.svg',
  endings: 'img/backdrop/home.svg',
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

// Puts the layer first in <main>, or takes it away.
// Call it right after the page's replaceChildren: that call removes whatever was in <main>.
// `backdrop` = { src, position } or null. The layer is decoration: aria-hidden, empty alt.
function setBackdrop(app, backdrop) {
  app.querySelector(':scope > .backdrop')?.remove();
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
  credit.textContent = backdrop ? `Picture: ${backdrop.credit}` : '';
}

// ---------------------------------------------------------------- tiny helpers

// The pixel-art picture of an entry (js/icons.js). Decoration: the type is also written in the row.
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

// ---- shared pieces of a page

// The title and first line of a page that is not a Region. `intro` is text, or an element the page changes later.
function pageHero(title, intro) {
  return h(
    'section',
    { class: 'hero hero--page' },
    h('div', { class: 'frame' }, h('h1', { class: 'hero-title' }, title), intro instanceof Node ? intro : h('p', { class: 'hero-intro' }, intro))
  );
}

function pageLayout(app, hero, ...content) {
  app.replaceChildren(hero, h('div', { class: 'frame content' }, ...content));
  applySiteBackdrop(app);
}

// A run of rows that belong to one Region (Route, Rosaries): a full-width band in the Region's own colours, with
// its window on the left. A Locked Region shows dark glass and no colour, as on Home.
// band = { headingId, regionId, name, href, meta, heroUrl, heroPosition, locked }
function regionBand(band, Heading, ...content) {
  return h(
    'section',
    { class: 'band', 'data-world': band.locked ? 'locked' : band.regionId, 'aria-labelledby': band.headingId },
    h(
      'div',
      { class: 'frame band-grid' },
      h(
        'div',
        { class: 'band-side' },
        h(
          'div',
          { class: 'band-window' },
          h(
            'div',
            { class: 'band-glass', 'aria-hidden': 'true' },
            band.heroUrl && !band.locked
              ? h('img', { src: band.heroUrl, alt: '', loading: 'lazy', decoding: 'async', style: { objectPosition: band.heroPosition || '50% 40%' } })
              : null
          ),
          h(
            'div',
            { class: 'band-title' },
            // The Region name is the link to its page (T31); the accessible name is the name itself.
            h(Heading, { class: 'route-name', id: band.headingId }, h('a', { href: band.href }, band.name)),
            h('p', { class: 'route-meta num' }, band.meta)
          )
        )
      ),
      h('div', { class: 'band-main' }, ...content)
    )
  );
}

// A row that stands for entries still hidden: how many, never which.
function hiddenRow(text) {
  return h(
    'li',
    { class: 'entry entry--hidden' },
    h('div', { class: 'entry-rail' }, h('span', { class: 'mark mark--bead mark--hidden', 'aria-hidden': 'true' })),
    h('div', { class: 'entry-body' }, h('p', { class: 'entry-note' }, text))
  );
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
  setWorld('default');
  const links = (message.links || []).map((link) => h('a', { href: link.href }, link.text));
  app.replaceChildren(
    h(
      'div',
      { class: 'frame main-plain' },
      h(
        'div',
        { class: 'message', role: 'alert' },
        h('h1', { class: 'message-title' }, message.heading),
        ...(message.paragraphs || []).map((text) => h('p', { class: 'message-text' }, text)),
        links.length ? h('p', { class: 'message-text' }, ...links.flatMap((a, i) => (i ? [' ', a] : [a]))) : null
      )
    )
  );
  // After replaceChildren, which removes whatever was in <main>: a message shows the default picture, never a Region's.
  setBackdrop(app, siteBackdropFor('default'));
}

// ------------------------------------------------------------------- the shell

// The parts that do not change when the player marks something: hero and title.
// Built once per Region (and again only if the Region flips between Locked and Available).
// Returns the element that renderBody fills.
export function renderShell(app, view) {
  const locked = view.mode === 'locked';
  const intro = locked
    ? 'Locked. You cannot enter yet. Finish what is below and this region opens.'
    : view.region.summary;
  setWorld(locked ? 'locked' : view.region.id);

  // A Locked Region never shows its picture: it gets the shared barred gate (nothing of its own, so nothing to spoil).
  const showImage = !locked && view.region.heroUrl;
  const backdrop = showImage ? null : siteBackdropFor(locked ? 'locked' : 'default');

  const hero = h(
    'section',
    { class: locked ? 'hero hero--region hero--locked' : 'hero hero--region' },
    showImage
      ? h('img', {
          class: 'hero-img',
          src: view.region.heroUrl,
          alt: '', // decorative: the Region name is the heading
          style: { objectPosition: view.region.heroPosition || '50% 40%' },
        })
      : null,
    h(
      'div',
      { class: 'frame' },
      h('a', { class: 'crumb', href: view.homeHref }, 'All regions'),
      h('h1', { class: 'hero-title' }, view.region.name),
      h('p', { class: 'hero-intro' }, intro)
    )
  );

  const layout = h('div', { class: 'layout' });
  // The foot of the page: on to the next Region, or back to all of them after the last one.
  const next = view.nextRegion
    ? { href: view.nextRegion.href, label: 'Next region', name: view.nextRegion.name }
    : { href: view.homeHref, label: 'That is the last region', name: 'Back to all regions' };
  const foot = h(
    'nav',
    { class: 'region-next', 'aria-label': 'Next region' },
    h(
      'a',
      { class: 'region-next-link', href: next.href },
      h('div', { class: 'frame' }, h('span', { class: 'region-next-name' }, next.name), h('span', { class: 'region-next-label' }, next.label))
    )
  );

  app.replaceChildren(hero, h('div', { class: 'frame content' }, layout), foot);
  setBackdrop(app, backdrop);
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

// The mark of an entry: its picture on a round plate (a Collectible) or a square one (a Task), with a small box in
// the corner that holds the tick. Grey while something is missing, in colour when it can be done, lit when done.
function mark(entry) {
  return h(
    'span',
    { class: markClasses(entry), 'aria-hidden': 'true' },
    entryIcon(entry),
    h('span', { class: 'mark-box' }, svg('svg', { viewBox: '0 0 12 12' }, svg('path', { d: 'M2.4 6.3 L5 8.9 L9.7 3.3' })))
  );
}

// The rail of a row: the thread down to the next row, and the mark, which is the done toggle.
function entryRail(entry, needsId) {
  const threadClasses = ['entry-thread'];
  if (entry.done) threadClasses.push('is-clear');
  else if (!entry.available) threadClasses.push('is-blocked');
  return h(
    'div',
    { class: 'entry-rail' },
    h('span', { class: threadClasses.join(' '), 'aria-hidden': 'true' }),
    h(
      'button',
      {
        type: 'button',
        class: 'entry-mark',
        'aria-pressed': String(entry.done === true),
        'aria-label': entry.name,
        'aria-describedby': entry.needs ? needsId : null,
        'data-action': 'toggle-done',
        'data-id': entry.id,
        'data-focus-key': `done:${entry.id}`,
      },
      mark(entry)
    )
  );
}

// "Step 12", or in words that the entry is off the Route.
function stepLabel(entry) {
  return h('span', { class: 'entry-step num' }, entry.onRoute === false ? 'Not on the route' : `Step ${entry.step}`);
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
    h('p', { class: 'choice-label' }, 'Choice point'),
    h('p', { class: 'choice-text' }, choiceText(choice), h('a', { href: choice.href }, 'See which before you go on'))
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
      h('span', { class: 'entry-name' }, entry.name),
      stepLabel(entry)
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
    entryRail(entry, needsId),
    body
  );
}

// ---- a Locked Region: what is missing, in route order, ending with the Region itself

function lockedChain(view) {
  const rows = view.chain.map((entry) => {
    const stateText = entry.done ? (entry.kind === 'task' ? 'Done' : 'Collected') : 'Not done yet';
    return h(
      'li',
      { class: entry.done ? 'entry is-done' : 'entry' },
      h(
        'div',
        { class: 'entry-rail' },
        h('span', { class: entry.done ? 'entry-thread is-clear' : 'entry-thread is-blocked', 'aria-hidden': 'true' }),
        // Not a button here, and in colour: each of these is something to go and do.
        mark({ ...entry, available: true })
      ),
      h(
        'div',
        { class: 'entry-body' },
        h('span', { class: 'entry-name' }, entry.name),
        h('div', { class: 'entry-meta' }, h('span', {}, `${typeLabel(entry.type)} in ${entry.regionName}`), sourceLink(entry)),
        h('p', { class: entry.done ? 'entry-state' : 'entry-state is-missing' }, stateText),
        entry.done ? null : h('p', { class: 'entry-link' }, h('a', { href: entry.regionHref }, `Go to ${entry.regionName}`))
      )
    );
  });

  const regionRow = h(
    'li',
    { class: 'entry entry--hidden entry-region' },
    h('div', { class: 'entry-rail' }, h('span', { class: 'mark mark--bead mark--hidden', 'aria-hidden': 'true' })),
    h(
      'div',
      { class: 'entry-body' },
      h('span', { class: 'entry-name' }, view.region.name),
      h('p', { class: 'entry-note' }, 'Opens when the steps above are done.')
    )
  );

  return h('ol', { class: 'chain entries' }, ...rows, regionRow);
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
    { class: 'side' },
    h('h2', { class: 'plate-heading' }, 'Done here'),
    countBlock('collectibles', 'Collectibles', view.counts.collectibles),
    countBlock('tasks', 'Tasks', view.counts.tasks),
    toggles,
    h(
      'p',
      { class: 'plate-help' },
      'A round mark is a collectible. Most count toward your totals; a few are only tracked and do not. A square mark is a task: it adds nothing by itself but opens something else. A grey picture means something is still missing.'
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
    h('span', {}, label)
  );
}

// "1 of 3" with a bar under it. kind 'collectibles' is lit; 'tasks' is quiet.
function countBlock(kind, label, count, { complete = false } = {}) {
  const text = `${count.done} of ${count.total}`;
  const percent = count.total > 0 ? Math.min(100, Math.round((count.done / count.total) * 100)) : 0;
  return h(
    'div',
    { class: `count-block count-block--${kind}${complete ? ' is-complete' : ''}` },
    h('p', { class: 'count-row' }, h('span', {}, label), h('span', { class: 'count-value num' }, text)),
    h(
      'div',
      {
        class: 'bar',
        role: 'progressbar',
        'aria-label': `${label}: ${text}`,
        'aria-valuemin': 0,
        'aria-valuemax': count.total,
        'aria-valuenow': count.done,
      },
      h('div', { class: 'bar-fill', style: { width: `${percent}%` } })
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
// The picture is in colour: a blocker is something the player can do now.
function holdingList(items) {
  return h(
    'ul',
    { class: 'holding-list' },
    ...items.map((item) =>
      h(
        'li',
        { class: 'holding-item' },
        mark({ ...item, available: true }),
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

// The place renderHomeBody fills. Home has no picture of its own: it takes the colours of the Region the next step
// is in, and shows the Regions themselves.
export function renderHomeShell(app) {
  const body = h('div', { class: 'home' });
  app.replaceChildren(body);
  const credit = document.getElementById('credit');
  if (credit) {
    credit.hidden = false;
    credit.textContent = `Region pictures: ${BACKDROP_CREDIT}`;
  }
  return body;
}

// view: see runHomePage in main.js. `first` is true on the first draw only: the windows light up once.
export function renderHomeBody(body, view, first) {
  setWorld(view.next ? view.next.regionId : 'default');
  body.replaceChildren(
    h('section', { class: 'now', 'aria-labelledby': 'next-heading' }, h('div', { class: 'frame now-grid' }, ...nextParts(view), totalsPlate(view.totals))),
    regionsSection(view.regions, first),
    h(
      'div',
      { class: 'frame home-rest' },
      h('div', { class: 'home-main' }, view.goal ? goalPlate(view.goal) : null, holdingSection(view)),
      typesSection(view.totals.byType)
    )
  );
}

// The one outside map the guide links to (CONTRACTS section 1 allows this Silksong address; no agent opens it).
// The guide has no map of its own (Athos, 2026-10-22). Home and the Trackers page both use it.
export const MAPGENIE_URL = 'https://mapgenie.io/hollow-knight-silksong/';

// What comes next, as the first thing on the page: its picture, its name as the page's title, and how to do it.
function nextParts(view) {
  const routeLink = h('a', { href: view.routeHref }, 'See the whole route');
  const mapLink = h('a', { href: MAPGENIE_URL, target: '_blank', rel: 'noopener' }, 'Map on MapGenie');
  const next = view.next;

  if (next) {
    return [
      h('div', { class: 'now-picture' }, mark({ ...next, available: true })),
      h(
        'div',
        { class: 'now-text' },
        view.fresh
          ? h('p', { class: 'now-welcome' }, 'This guide puts every collectible and every ending of a run in order. Mark what you finish, and the next step appears here.')
          : null,
        h('h1', { class: 'now-name', id: 'next-heading' }, next.name),
        h('p', { class: 'now-where' }, `Next on the route: step ${next.step}, in ${next.regionName}`),
        h('p', { class: 'now-how' }, next.how),
        next.choice
          ? h('p', { class: 'choice-text choice-text--plate' }, choiceText(next.choice), h('a', { href: next.choice.href }, 'See which before you go on'))
          : null,
        h('div', { class: 'button-row' }, h('a', { class: 'button button--primary', href: next.regionHref }, `Open ${next.regionName}`), goalButton(next)),
        h('p', { class: 'link-row' }, routeLink, mapLink, next.source ? sourceLink(next) : null)
      ),
    ];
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
  return [
    h(
      'div',
      { class: 'now-text now-text--wide' },
      h('h1', { class: 'now-name', id: 'next-heading' }, heading),
      h('p', { class: 'now-how' }, text),
      h('p', { class: 'link-row' }, routeLink, mapLink)
    ),
  ];
}

// The Home plate for the Goal (docs/CONTRACTS.md section 5). goal = { name, type, regionName, done, left,
// firstAvailable: { name, type, regionName } | null, href }. main.js passes no goal when there is none or
// when the stored id is no longer in the guide, so the plate never needs an empty state.
function goalPlate(goal) {
  let status;
  if (goal.done) status = 'Done.';
  else if (goal.closed) status = 'Closed on this run: an ending you reached took it away.';
  else {
    const now = goal.firstAvailable ? ` You can do this one now: ${goal.firstAvailable.name}, in ${goal.firstAvailable.regionName}.` : '';
    status = [h('strong', { class: 'num' }, String(goal.left)), ` left, the goal included.${now}`];
  }
  return h(
    'section',
    { class: 'plate goal-plate', 'aria-labelledby': 'goal-plate-heading' },
    mark({ ...goal, available: true }),
    h(
      'div',
      {},
      h('h2', { class: 'section-heading', id: 'goal-plate-heading' }, 'Your goal: ', goal.name),
      h('p', { class: 'plate-text' }, status),
      h('p', { class: 'link-row' }, h('a', { href: goal.href }, goal.done || goal.closed ? 'Open your goal' : 'See everything it needs'))
    )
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
  );
}

// Three counts in large type. A Task count and an Ending count never add to the first one.
function totalsPlate(totals) {
  const row = (count, label) => h('p', { class: 'total' }, h('span', { class: 'total-count num' }, `${count.done}`, h('span', {}, ` of ${count.total}`)), ' ', h('span', { class: 'total-label' }, label));
  return h(
    'aside',
    { class: 'totals', 'aria-label': 'Your run' },
    row(totals.collectibles, 'collectibles'),
    row(totals.tasks, 'tasks'),
    totals.endings ? row(totals.endings, h('a', { href: totals.endings.href }, 'endings')) : null
  );
}

function typesSection(byType) {
  if (!byType.length) return null;
  return h(
    'section',
    { 'aria-labelledby': 'types-heading' },
    h('h2', { class: 'section-heading', id: 'types-heading' }, 'Collectibles by type'),
    h('div', { class: 'type-list' }, ...byType.map((row) => countBlock('collectibles', typeLabel(row.type), row, { complete: row.done === row.total })))
  );
}

// The Regions the player can enter are picture cards; the one with the next step leads, larger. The others are
// a short list of names that says what each still needs, so space goes to what the player can use now.
function regionsSection(cards, first) {
  const open = cards.filter((card) => card.state !== 'locked' && card.state !== 'empty');
  const locked = cards.filter((card) => card.state === 'locked');
  const empty = cards.filter((card) => card.state === 'empty');
  const lead = open.find((card) => card.hasNext);
  const ordered = lead ? [lead, ...open.filter((card) => card !== lead)] : open;

  const classes = ['places'];
  if (lead) classes.push('places--led');
  if (first) classes.push('is-filling');

  return h(
    'section',
    { class: 'regions', 'aria-labelledby': 'regions-heading' },
    h(
      'div',
      { class: 'frame' },
      h('h2', { class: 'section-heading section-heading--big', id: 'regions-heading' }, 'Regions'),
      cards.length ? null : h('p', { class: 'section-intro' }, 'The guide has no regions yet.'),
      ordered.length ? h('ul', { class: classes.join(' ') }, ...ordered.map(placeCard)) : null,
      closedRegions(`${locked.length} still locked`, locked),
      closedRegions('Not in the guide yet', empty)
    )
  );
}

// One Region the player can enter. card: see regionCard in main.js.
function placeCard(card) {
  // A Region with no Collectibles is measured by its Tasks, so its bar still has something to show.
  const useTasks = card.collectibles.total === 0;
  const count = useTasks ? card.tasks : card.collectibles;
  const seen = card.state !== 'available';
  const share = card.state === 'complete' ? 1 : seen && count.total > 0 ? count.done / count.total : 0;

  const facts = [];
  if (card.hasNext) facts.push('The next step is here.');
  if (card.state === 'complete') facts.push('Complete.');
  facts.push(seen ? `${count.done} of ${count.total} ${useTasks ? 'tasks' : 'collectibles'}` : 'Not visited yet');

  return h(
    'li',
    { class: card.hasNext ? 'place is-here' : 'place', 'data-world': card.id },
    h(
      'a',
      { class: 'place-link', href: card.href },
      card.heroUrl ? h('img', { class: 'place-picture', src: card.heroUrl, alt: '', decoding: 'async', style: { objectPosition: card.heroPosition } }) : null,
      h(
        'span',
        { class: 'place-words' },
        h('span', { class: 'place-name' }, card.name),
        ' ',
        h('span', { class: 'place-facts num' }, facts.join(' ')),
        h('span', { class: 'place-bar', 'aria-hidden': 'true' }, h('span', { class: 'place-bar-fill', style: { width: `${Math.round(share * 100)}%` } }))
      )
    )
  );
}

// Regions that cannot be opened: a Locked one links to its page, which lists everything it needs. A Region with no
// entries has nothing to open, so it is not a link.
function closedRegions(heading, cards) {
  if (!cards.length) return null;
  const words = (card) => [h('span', { class: 'closed-name' }, card.name), ' ', card.needs ? h('span', { class: 'closed-needs num' }, card.needs) : null];
  return h(
    'div',
    { class: 'closed' },
    h('h3', { class: 'closed-heading' }, heading),
    h(
      'ul',
      { class: 'closed-list' },
      ...cards.map((card) => h('li', {}, card.state === 'empty' ? h('div', { class: 'closed-link' }, ...words(card)) : h('a', { class: 'closed-link', href: card.href }, ...words(card))))
    )
  );
}

// --------------------------------------------------------------------- route

// Hero, and the layout renderRouteBody fills. Built once. Returns the layout element.
export function renderRouteShell(app) {
  const layout = h('div', { class: 'route' });
  app.replaceChildren(pageHero('Route', 'Every step across all regions, in order. Anything waiting on something else shows what it needs.'), layout);
  applySiteBackdrop(app);
  return layout;
}

// view: see runRoutePage in main.js. The filters come before the list, for the eye and for the keyboard.
export function renderRouteBody(layout, view) {
  layout.replaceChildren(routeControls(view), ...routeList(view));
}

function routeControls(view) {
  return h(
    'div',
    { class: 'frame route-controls' },
    h(
      'section',
      { 'aria-labelledby': 'filters-heading' },
      h('h2', { class: 'section-heading', id: 'filters-heading' }, 'Show on the route'),
      h(
        'div',
        { class: 'toggles' },
        switchControl('only-now', 'Only what I can do now', view.onlyNow),
        switchControl('hide-done', 'Hide finished steps', view.hideDone),
        switchControl('show-all', 'Show everything, spoilers included', view.showAll)
      ),
      // The Route is long: this is the way to where the player is in it.
      view.next
        ? h('a', { class: 'button button--primary rail-jump', href: `#entry-${view.next.id}`, 'data-focus-key': 'jump-next' }, `Go to the next step: ${view.next.name}`)
        : null
    ),
    h(
      'section',
      { 'aria-labelledby': 'rail-holding-heading' },
      h('h2', { class: 'section-heading', id: 'rail-holding-heading' }, 'Holding you up'),
      view.holding.length ? holdingList(view.holding) : h('p', { class: 'plate-help' }, 'Nothing is blocked right now.')
    )
  );
}

function routeList(view) {
  if (!view.hasEntries) return [h('p', { class: 'frame plate-text' }, 'The guide has no entries yet.')];
  if (view.groups.length === 0) return [h('p', { class: 'frame plate-text' }, 'No steps match these choices. Turn one off to see more.')];
  return [
    ...view.groups.map(routeGroup),
    h('p', { class: 'frame route-legend' }, 'A round mark is a collectible. Most count toward your totals; a few are only tracked and do not. A square mark is a task: it adds nothing by itself but opens something else. A grey picture means something is still missing.'),
  ];
}

function routeGroup(group) {
  const range = group.firstStep === group.lastStep ? `Step ${group.firstStep}` : `Steps ${group.firstStep} to ${group.lastStep}`;
  let hidden = null;
  if (group.hiddenCount) {
    hidden = hiddenRow(
      group.locked
        ? `${pluralEntries(group.hiddenCount)} hidden. They appear once this region is open and you visit it.`
        : `${group.rows.length ? 'And ' : ''}${pluralEntries(group.hiddenCount)} hidden until you visit this region.`
    );
  }
  return regionBand(
    { ...group, headingId: `group-${group.regionId}-${group.firstStep}`, meta: range },
    'h2',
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
  const plate = h('section', { class: 'plate', 'aria-labelledby': 'account-heading' });
  const message = h('p', { class: 'form-message', 'aria-live': 'polite' });
  pageLayout(
    app,
    pageHero('Account and backup', 'Your progress is saved on this device. Sign in to keep it in sync everywhere.'),
    h('div', { class: 'account-column' }, plate, message)
  );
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
  const tabs = h('div', { class: 'tk-tabs', role: 'tablist', 'aria-label': 'Trackers' });
  const main = h('div', {});
  const rail = h('aside', { class: 'tk-plan', 'aria-label': 'Plan and options' });
  pageLayout(app, pageHero('Trackers', 'Everything there is to find, one type at a time. Press a picture when you have it.'), tabs, main, rail);
  return { tabs, main, rail };
}

// view: see runTrackersPage in trackers-page.js.
export function renderTrackersBody(parts, view) {
  parts.tabs.replaceChildren(...view.tabs.map(trackerTab));
  parts.main.replaceChildren(trackerPanel(view.panel, switchControl('show-all', 'Show everything, spoilers included', view.showAll)));
  parts.rail.replaceChildren(
    h(
      'div',
      { class: 'rail-section' },
      h('h2', { class: 'section-heading' }, 'Plan with what you have'),
      h(
        'ul',
        { class: 'holding-list tk-plan-list' },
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
    h(
      'p',
      { class: 'plate-help' },
      'A round mark is something you can obtain. A square mark is a task: it adds nothing by itself but opens something else. Not counted means an entry is tracked here but does not add to the 100 percent count on Home.'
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

function trackerPanel(panel, showAllSwitch) {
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
    stateLine = h('span', { class: 'tk-state is-complete' }, 'Complete');
  } else if (panel.state === 'nothing') {
    stateLine = h('span', { class: 'tk-state' }, 'Nothing marked yet');
  }

  // The bar is lit when something here counts toward 100 percent, and quiet when nothing does.
  const kind = complete || panel.hasCounted ? 'collectibles' : 'tasks';

  return h(
    'section',
    attrs,
    h(
      'div',
      { class: 'tk-panel-head' },
      h('h2', { class: 'tk-panel-title' }, panel.label, stateLine),
      h('div', { class: 'tk-summary' }, countBlock(kind, 'Done', { done: panel.done, total: panel.total }, { complete }), h('p', { class: 'tk-note' }, panel.note)),
      showAllSwitch
    ),
    ...panel.groups.map((group) => trackerGroup(group, panel.label))
  );
}

// One group of a tab: an optional sub-heading, then its entries side by side. Each group is its own list,
// so a screen reader hears the list under the right heading.
// A heading that would only repeat the tab's own title is left out.
function trackerGroup(group, panelLabel) {
  return h(
    'div',
    { class: 'tk-group' },
    group.heading && group.heading !== panelLabel ? h('h3', { class: 'tk-group-title' }, group.heading) : null,
    h('ol', { class: 'tk-list' }, ...group.rows.map(trackerRow), group.hiddenCount ? trackerHiddenRow(group) : null)
  );
}

// One entry. The Region name links to its page (T31, as on the Route), so there is no
// separate "Open region" link.
function trackerRow(entry) {
  const needsId = `needs-${entry.id}`;
  return h(
    'li',
    { class: entry.done ? 'entry is-done' : 'entry' },
    entryRail(entry, needsId),
    h(
      'div',
      { class: 'entry-body' },
      h('div', { class: 'entry-head' }, h('span', { class: 'entry-name' }, entry.name)),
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
  return hiddenRow(`${pluralEntries(group.hiddenCount)} hidden until you visit ${group.hiddenRegions === 1 ? 'its region' : 'their regions'}.`);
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
  const layout = h('div', { class: 'route' });
  app.replaceChildren(pageHero('Rosaries', 'Tick the shop entries you have bought. The page adds up what the rest still costs.'), layout);
  applySiteBackdrop(app);
  return layout;
}

// view: see runRosariesPage in rosaries-page.js. The total comes before the list.
export function renderRosariesBody(layout, view) {
  if (view.empty) {
    layout.replaceChildren(
      h(
        'div',
        { class: 'frame content' },
        h(
          'section',
          { class: 'plate' },
          h('h2', { class: 'plate-heading' }, 'Not in the guide yet'),
          h('p', { class: 'plate-text' }, 'Shop entries and their prices ship in a later batch. Until then there is nothing to add up.'),
          h('p', {}, h('a', { href: view.trackersHref }, 'Back to all trackers'))
        )
      )
    );
    return;
  }
  layout.replaceChildren(
    h('div', { class: 'frame rosaries-top' }, rosariesTotal(view), nextToBuy(view)),
    h('h2', { class: 'visually-hidden' }, 'Shops by region'),
    ...view.groups.map(rosariesGroup),
    h(
      'p',
      { class: 'frame route-legend' },
      'Tick an entry when you buy it. A round mark is a collectible and a square mark is a task. Entries marked Not counted are tracked here but do not add to the 100 percent count on Home.'
    )
  );
}

function rosariesTotal(view) {
  return h(
    'section',
    { 'aria-labelledby': 'need-heading' },
    h('h2', { class: 'section-heading', id: 'need-heading' }, 'Still needed'),
    h('p', { class: 'tk-need num' }, formatRosaries(view.need)),
    h('p', { class: 'plate-text' }, view.needLabel),
    countBlock('collectibles', 'Bought', view.bought, { complete: view.complete }),
    switchControl('show-all', 'Show everything, spoilers included', view.showAll)
  );
}

// The plate above the list. With something to buy it names the entry and has its own button, so the next
// purchase is one press away; otherwise it says why there is nothing to buy.
function nextToBuy(view) {
  const next = view.next;
  if (next) {
    return h(
      'section',
      { class: 'plate tk-next', 'aria-labelledby': 'next-buy-heading' },
      h('h2', { class: 'section-heading', id: 'next-buy-heading' }, 'Next to buy'),
      h('div', { class: 'tk-next-head' }, mark({ ...next, available: true }), h('p', { class: 'next-name' }, next.name)),
      h(
        'div',
        { class: 'entry-meta' },
        h('span', {}, typeLabel(next.type)),
        h('span', {}, next.regionName),
        next.uncounted ? h('span', { class: 'flag-uncounted' }, 'Not counted') : null,
        sourceLink(next)
      ),
      h('p', { class: 'tk-price-line' }, `${rosaryText(next.price)}. Buying it leaves ${formatRosaries(next.leaves)} still needed.`),
      h('p', { class: 'plate-text' }, 'The first shop entry in route order that you can buy now and have not bought.'),
      h(
        'div',
        { class: 'button-row' },
        h(
          'button',
          {
            type: 'button',
            class: 'button button--primary',
            'data-action': 'toggle-done',
            'data-id': next.id,
            'data-focus-key': 'next-buy',
          },
          'Mark as bought'
        ),
        h('a', { class: 'button button--secondary', href: next.regionHref }, `Open ${next.regionName}`)
      )
    );
  }

  if (view.complete) {
    return h(
      'section',
      { class: 'plate tk-next', 'aria-labelledby': 'next-buy-heading' },
      h('h2', { class: 'next-name', id: 'next-buy-heading', tabindex: '-1' }, 'Nothing left to buy'),
      h('p', { class: 'plate-text' }, 'Every shop entry in the guide is marked as bought.')
    );
  }

  // Entries are left, but each one needs something else first.
  return h(
    'section',
    { class: 'plate tk-next', 'aria-labelledby': 'next-buy-heading' },
    h('h2', { class: 'next-name', id: 'next-buy-heading', tabindex: '-1' }, 'Nothing you can buy yet'),
    h('p', { class: 'plate-text' }, 'Every shop entry that is left needs something else first. The entries below say what.')
  );
}

function rosariesGroup(group) {
  return regionBand(
    { ...group, regionId: group.id, headingId: `shop-${group.id}` },
    'h3',
    h('ol', { class: 'entries' }, ...group.rows.map(rosaryRow), group.hiddenNote ? hiddenRow(group.hiddenNote) : null)
  );
}

// One shop entry: name and price on the first line, then type, flags and what it needs.
function rosaryRow(entry) {
  const needsId = `needs-${entry.id}`;
  return h(
    'li',
    { class: entry.done ? 'entry is-done' : 'entry' },
    entryRail(entry, needsId),
    h(
      'div',
      { class: 'entry-body' },
      h('div', { class: 'entry-head tk-head' }, h('span', { class: 'entry-name' }, entry.name), h('span', { class: 'tk-price num' }, rosaryText(entry.price))),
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
  const layout = h('div', {});
  pageLayout(app, pageHero('Builds', intro), layout);
  return { layout, intro };
}

// view: see runBuildsPage in builds-page.js. The Crests come first, so everyone chooses one before reading its slots.
export function renderBuildsBody(parts, view) {
  parts.intro.textContent = view.intro;

  if (view.noCrest) {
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

  parts.layout.replaceChildren(buildsCrests(view), buildsMain(view.crest));
}

function buildsCrests(view) {
  return h(
    'section',
    { class: 'bd-crests', 'aria-label': 'Your Crests' },
    h(
      'fieldset',
      { class: 'bd-fieldset' },
      h('legend', { class: 'visually-hidden' }, 'Choose a Crest'),
      h('ul', { class: 'tk-crests' }, ...view.crests.map(crestChoice))
    ),
    h(
      'p',
      { class: 'plate-help' },
      `You own ${view.ownedCount} Tools and Silk Skills. Each slot lists only the ones you have marked as done that fit it. `,
      h('a', { href: view.trackersHref }, 'Open the Crests tracker')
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
      entryIcon(crest),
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
    'section',
    { class: 'bd-crest', 'aria-labelledby': 'crest-title' },
    h('div', { class: 'bd-head' }, h('div', {}, ...head), saveBar(crest.bar)),
    crest.problems ? problemsCallout(crest.problems) : null,
    h('div', { class: 'tk-slots' }, ...crest.colours.map(slotSection)),
    openedSlots(crest.opened)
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

// The status line is not a live region of its own: the
// page script announces every change through #announcer, because this element is replaced on every render and a
// replaced live region is not reliably read out.
function saveBar(bar) {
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

function slotSection(colour) {
  const headingId = `slot-${colour.colour}`;
  return h(
    'section',
    { class: `tk-slot tk-slot--${colour.colour}`, 'aria-labelledby': headingId },
    h('h3', { class: 'tk-slot-name', id: headingId }, colour.title),
    h('p', { class: 'tk-slot-meta num' }, colour.meta),
    h('ol', { class: 'tk-slot-list' }, ...colour.rows.map(slotRow))
  );
}

function slotRow(row) {
  const shape = `mark mark--bead mark--slot${row.filled ? '' : ' is-empty'}${row.problem ? ' is-blocked' : ''}`;
  const item = row.item || (row.overflow ? { id: row.id } : null);
  const rail = h('div', { class: 'entry-rail' }, h('span', { class: shape, 'aria-hidden': 'true' }, item ? entryIcon(item) : null));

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
  const layout = h('div', { class: 'layout' });
  pageLayout(app, pageHero('Endings', 'What each ending still needs, and which ones close others for good.'), layout);
  return layout;
}

// view: see runEndingsPage in endings-page.js. The rail is first in the document, as on the Route page.
export function renderEndingsBody(layout, view) {
  if (view.endings.length === 0) {
    layout.replaceChildren(
      h('section', { class: 'plate' }, h('h2', { class: 'plate-heading' }, 'Not in the guide yet'), h('p', { class: 'plate-text' }, 'The endings ship in a later batch.'))
    );
    return;
  }
  layout.replaceChildren(
    h(
      'aside',
      { class: 'side', 'aria-labelledby': 'endings-rail-heading' },
      h('h2', { class: 'plate-heading', id: 'endings-rail-heading' }, 'On this run'),
      countBlock('collectibles', 'Endings reached', view.count, { complete: view.count.done === view.count.total }),
      switchControl('show-all', 'Show everything, spoilers included', view.showAll),
      h('p', { class: 'plate-help' }, 'An ending counts as reached when everything under it is marked done. The page follows your marks: undo one and the ending opens again.')
    ),
    h('div', { class: 'main-column' }, ...view.endings.map(endingGroup))
  );
}

// One Ending: its name (or its number while hidden), where it stands, what it closes, and its conditions as
// ordinary entry rows, so they can be ticked or made the Goal here.
function endingGroup(ending) {
  const headingId = `ending-${ending.id}`;
  return h(
    'section',
    { class: 'ending', 'aria-labelledby': headingId },
    h('h2', { class: 'ending-name', id: headingId }, ending.title),
    h('p', { class: `ending-state ending-state--${ending.state}` }, ending.stateText),
    ending.warning ? h('p', { class: 'ending-warning' }, ending.warning) : null,
    h(
      'ol',
      { class: 'entries' },
      ...(ending.shown ? ending.rows.map((row) => entryRow(row)) : [hiddenRow('Its name and last step stay hidden until you visit the region it happens in.')])
    ),
    ending.shown ? h('p', { class: 'entry-meta' }, sourceLink({ name: ending.title, source: ending.source })) : null
  );
}

// ---------------------------------------------------------------------- goal

// The Goal page (<body data-page="goal">, docs/CONTRACTS.md section 5). Built once; renderGoalBody fills it.
// Returns { intro, layout }: the hero's first line, and the part that is replaced.
export function renderGoalShell(app) {
  const intro = h('p', { class: 'hero-intro' });
  const layout = h('div', {});
  pageLayout(app, pageHero('Your goal', intro), layout);
  return { intro, layout };
}

// view.mode is 'list' | 'none' | 'done' | 'retired'; see runGoalPage in goal-page.js for the fields.
export function renderGoalBody(parts, view) {
  const list = view.mode === 'list';
  parts.intro.textContent = list
    ? 'Everything it still needs, in route order, with the goal last.'
    : 'Pick one entry and see everything it still needs.';
  parts.layout.className = list ? 'layout' : '';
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
    { class: 'side', 'aria-labelledby': 'goal-heading' },
    h(
      'div',
      { class: 'rail-section' },
      mark({ ...goal, available: true }),
      h('h2', { class: 'plate-heading', id: 'goal-heading' }, goal.name),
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
      'Tick a row when you finish it and it leaves the list. A round mark is a collectible and a square mark is a task. A grey picture means something is still missing.'
    )
  );
}

// One row of the Goal's list. Rows here are the Goal's requirements, so they carry no "Make this my goal"
// control; the Goal's own row (the last) says "Your goal" in words. entry = a row of view.rows.
function goalRow(entry) {
  const needsId = `needs-${entry.id}`;
  return h(
    'li',
    { class: entry.isNext ? 'entry entry--next' : 'entry' },
    entryRail(entry, needsId),
    h(
      'div',
      { class: 'entry-body' },
      h(
        'div',
        { class: 'entry-head' },
        h('span', { class: 'entry-name' }, entry.name),
        stepLabel(entry)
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

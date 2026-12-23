# Design

This document is the written contract for how the site looks. **On 2026-12-22 Athos asked for a full redesign ("make it 200% better visually, you can redesign whatever you want").** Sections 2 to 5 and 9 describe that new look, and the site itself is the ground truth for it. The pictures and mockups in `docs/design/` show the design before it: they stay as history, and only the states and copy they show still hold. The design choices are Claude's and await Athos's review.

**Read this first: the mockups contain sample content, not guide data.** Entry names, step numbers, requirements, counts, region states and the "Next on the route" plate in `docs/design/` only show states a screen can be in. They were written to look realistic and have **not** been checked against the wiki or any other source. Never copy a name, step, requirement or number from a mockup into `data/` or into the interface code. Real content comes from Athos and the wiki in Phase 3.

## 1. What is in `docs/design/`

| Folder | What it is |
|---|---|
| `screens/` | PNG screenshots of every screen and state. Look at these first. |
| `mockups/` | The same screens as static HTML (open in a browser). Styles are inline so the exact sizes, colors and spacing can be read from the markup. Image paths are relative and work from this folder. |
| `art/` | `deep-docks-hero-drawn.svg` (+ preview PNG): a hand-drawn fallback hero, no game assets. |

| Screen | PNG | Mockup | Page |
|---|---|---|---|
| Home | `01-home.png` | `Home.html` | `index.html` |
| Region (Available / Visited) | `02-region-deep-docks.png` | `Main.html` | `region.html?id=...` |
| Region (Locked) | `03-region-locked-far-fields.png` | `Locked.html` | `region.html?id=...` |
| Route | `04-route.png` | `Route.html` | `route.html` |
| Account, signed out | `05-account-signed-out.png` | `Account.html` | `account.html` |
| Account, signed in | `06-account-signed-in.png` | `Account.html` (signed-in state) | `account.html` |
| Region on a phone (390 px) | `07-region-phone.png` | `RegionMobile.html` | `region.html` at phone width |

The mockups were exported from an editable design canvas. They are static: no sign-in, no saving and no real data. The mockup HTML is a reference to read, not code to ship.

## 2. Idea in one paragraph

The guide is a set of 28 places, one per Region, and the player's Run lights them up. What is done is lit; what is not is dark. Every Region has its own colours, taken from its own picture, and the page takes them on: open Deep Docks and everything is red, follow the Route and each stretch changes colour as you walk into the next Region. Everything else stays quiet: flat surfaces, two typefaces, no borders for decoration. The thread that ran down every page stays, now hung with the entries' own pictures.

## 3. Tokens and colour worlds

All of them are in `css/base.css`; no other file holds a colour.

A **world** is four numbers: the hue and strength of the ground (`--wh`, `--wc`) and of its light (`--lh`, `--lc`). `data-world="<region id>"` on an element puts it, and everything inside it, in that world. There is one per Region, one for `locked` (dark glass, no colour) and one per page that is not a place (`trackers`, `rosaries`, `builds`, `goal`, `account`, `endings`, `default`). Home takes the world of the next step.

Each token has a fixed lightness and takes only hue and strength from its world. That is what keeps text readable in all of them; `tests/worlds.test.js` works out every pair for every world (WCAG AA: 4.5:1 for text, 3:1 for a control's outline). A new Region needs a line in the list, or that test fails.

| Token | Use |
|---|---|
| `--deep`, `--well`, `--ground`, `--raised` | surfaces, darkest first: scrims and the footer, fields, the page, plates |
| `--lit` | the surface of the one row that is next |
| `--hung` | the plate behind a picture: a mid tone, so white and black sprites both read |
| `--line`, `--edge` | rules and the thread still to walk; the outline of a control |
| `--soft`, `--ink` | second voice; text |
| `--light` | what is lit: done, next, the primary button |
| `--lost` | what can be missed, or is closed |
| `--slot-red`, `--slot-blue`, `--slot-yellow`, `--slot-white` | Tool colours: facts of the game, the same in every world |

## 4. Typography

- **Display: Grenze Gotisch**, weight 500: a blackletter that is still easy to read. Logo, titles, entry names, big counts. Titles run from 52 to 128px.
- **Body and UI: Alegreya Sans**, 400, 500 and 700. Body 18px, small text 16px, nothing under 15px. Lines stop at about 64 characters.
- Figures are proportional, except where they sit in columns (`.num`).
- Both are self-hosted (`css/fonts/`), so a visitor's browser contacts no font service.
- Sentence case everywhere. No all-caps labels.

## 5. Components

- **Region card** (Home; Athos, 2026-12-22 and 23): a picture with the Region's name, its state and a bar. Every Region with entries has one from the start of a Run. The one with the next step leads: larger, ringed in `--light`. The other open ones follow in `order`, then the Locked ones: picture dimmed and nearly grey, `--soft` text, no bar, and what they need. Athos chose this knowing that a dimmed picture gives a little away; the Locked Region's own page and its Route band still show none. The grid ends flush, because the last cards of an uneven row widen. The shade sits behind the words only, so an open picture stays bright and the words read over any of them.
- **Regions with no entries** (Home): a list of names under "Not in the guide yet", not links.
- **Region card states** are the card's text: "Complete.", the count when Visited, "Not visited yet" when Available, "Needs Lace, plus 4 earlier steps" when Locked, and "The next step is here.". **Complete** means every entry in the Region that is on the Route is done, Tasks included (contract section 1, "On the Route or not"); the bar follows Collectibles only (Tasks in a Region that has no Collectibles).
- **Mark:** the entry's picture on a plate, and the plate is the done button (`aria-pressed`, 88px, 64px on a phone). **Round is a Collectible, square is a Task.** Grey picture: something is missing. Colour: it can be done. Lit plate and a tick: done. Next: a thick ring of light. The tick box at its corner says it can be pressed; where a mark only illustrates, the box is not drawn.
- **Thread:** a 2px line from each mark to the next. Light where the player has been, dashed where something is missing.
- **Entry row:** name, "Step N" at the right, type, Sub-area and Source, then `how`, the "Needs" line and "Make this my goal". The next row lies on `--lit`.
- **Hero (Region page):** the picture fills the width and sinks into the page; the title stands on that fade, so it reads over any picture.
- **Band** (Route, Rosaries): one per Region, edge to edge in its own world, with its picture at the left in a pointed arch (the `--lancet` mask), following the rows. On a phone the arch becomes a strip of the picture above them.
- **Collection** (Trackers): entries side by side, three across on a wide screen. **Crest picker** (Builds): the Crests as large pictures. **Slots:** one column per colour under a line of that colour; the heading names the colour too.
- **Plate:** a flat `--raised` surface, only for things you act on. Side columns have no box.
- **Buttons:** primary filled with `--light`, secondary outlined, the destructive one in `--lost`. 50px tall (44px for small ones).
- **Goal box:** one line at the bottom right (the full width on a phone), closed until the player opens it.
- **Focus:** a 3px `--ink` ring, everywhere.
- **Footer:** the credits and the data-source line ("Guide text written in our own words from the Hollow Knight: Silksong wiki and other references. Each entry links its source. Not affiliated with Team Cherry.").

Motion answers what the player does: a mark fills, Home changes colour when the next step moves to another Region. `prefers-reduced-motion: reduce` turns all of it off.

## 6. Screens and states

### Home (`index.html`)
1. **The next step** (the first entry on the Route not done whose requirements are met) opens the page: its picture, its name as the page's title, "Next on the route: step N, in <Region>", its `how`, "Open <Region>" and "Make this my goal". Beside it the totals: Collectibles, Tasks, Endings. A new game gets one sentence above the name that says what the guide does.
2. **Regions:** a picture card for each: the next step's Region first, the other open ones in `order`, then the Locked ones, dimmed.
3. **Your goal**, when there is one, then **What is holding you up:** the few missing requirements that block the most entries or a whole Region.
4. **Collectibles by type**, with bars.
Empty state (new game): nothing is done, so the totals read "0 of N" and the next plate points at the first entry of the Route. Never show example progress.

### Region (`region.html?id=`)
- Hero with the Region name and its `summary`; "All regions" link above the title.
- Entries in `step` order down the thread, with the states in section 5.
- Right column (below the list on a phone): **Your thread here** (Collectibles "1 of 3", Tasks "0 of 4"), "I have visited this region" and "Show everything, spoilers included".
- **Locked Region:** only the name and what is missing. Heading "Locked. You cannot enter yet. Finish what is below and this region opens." Then the missing requirements in route order, each with its Region and a Collected / Not done yet state (a Task reads Done / Not done yet, since a Task is not collected; decided 2026-10-20), a "Go to <Region>" link, and the Region itself as the last step ("Opens when the steps above are done."). Below it: "Its entries stay hidden" with "They appear once you visit the region. Turn on show everything if you want to read ahead." and the same show-everything toggle.
- **What spoiler hiding covers** (decided 2026-10-20, QA finding F3): a Region's *own* entries stay hidden until it is Visited. The names of the requirements a Locked Region or a Locked entry still needs are always shown, with their Region, because "what is missing" is the point of the guide (`docs/STRUCTURE.md` section 2: "show only the name and what is missing"). The next step on Home and the Route is always shown too.
- **Region not Visited and Available:** entries are hidden behind the same notice until the player marks the Region Visited, completes something in it, or turns on show everything.
- Phone layout (390 px): one column, 16px side padding, hero at least `380px` tall (it grows when a long title wraps; QA G2-1, accepted 2026-10-20), the title smaller (`clamp` handles it), the totals after the entry list. (`07-region-phone.png` shows them before it; this text wins, so the entries come first on a small screen. Decided 2026-10-20, QA finding F7.)

### Route (`route.html`)
- Title "Route", intro "Every step across all regions, in order. Anything waiting on something else shows what it needs."
- Entries grouped under a Region heading ("Deep Docks" as a link to the Region page, "Steps 34 to 40"), all in `step` order.
- **Show on the route** filter: "Only what I can do now", "Hide finished steps".
- Spoilers on the Route: entries in a Region that is not Visited show only as a count, except the next step, which is always shown (Home names it anyway; Athos, 2026-10-20).
- **Holding you up** rail (right on desktop, above the list on a phone).
- A "Can be missed" flag on missable entries, with the reason in the entry body.
- **Choice point** marker: "The next step closes at least one ending for good. The guide names which ones before you get there, so you can plan for it." Built 2026-12-22 as "The next step closes 2 endings for good on this run. See which before you go on": the count comes from the data, and the names stay on the Endings page because they are spoilers (`docs/CONTRACTS.md` sections 2b and 5).
- A legend line at the bottom of the list, on a phone too (QA G2-4, decided 2026-10-20): "A round mark is a collectible. Most count toward your totals; a few are only tracked and do not. A square mark is a task: it adds nothing by itself but opens something else. A grey picture means something is still missing."

### Account and backup (`account.html`)
- Title "Account and backup"; intro "Your progress is saved on this device. Sign in to keep it in sync everywhere."
- **Sign in to sync** (signed out): "You can use the guide without an account. Signing in saves your progress online and combines it with what is already on this device." Buttons "Continue with Google", "Continue with GitHub" and "Or get a sign-in link by email" with an email field and "Email me the link". Signed-in state (see `06-account-signed-in.png`): the section becomes "Your account" with "Signed in as <email>", a sync status line ("Synced just now."), a "Progress combined" plate after the first sign-in ("N entries were done on this device and M in your account. K are done now. Anything done on either side stayed done, and nothing was removed."), a "Sign out" button and the line "Signing out keeps your progress on this device."
- **Backup file:** "Download backup" and "Add a backup file". Helper: "Adding a backup keeps everything you have and adds what the file has. It never removes progress." (Union import, confirmed by Athos in Phase 0.)
- **Start a new run:** "Clears your progress on this device so you can start again from nothing. You get a chance to download a backup first." The text says "on this device" when signed out and "on this device and in your account" when signed in. The "Start a new run" button opens a confirmation plate: "This clears all your progress <where>. It cannot be undone." with "Download backup first", "Clear my progress" and "Cancel".
- **How saving works:** three short rows: On this device, In your account, When they differ ("The first time you sign in, both are combined. After that, the most recent change wins.").
- **Guide data:** the data version and the number of Regions in the guide, read from `data/`.

### Goal (`goal.html`, added 2026-10-20; mockup pending, so this is the brief, not the design)
- The player picks one entry with "Make this my goal" on any entry row or the "Next on the route" plate; the page lists what it still needs, in Route order, the Goal last (`docs/CONTRACTS.md` section 5, "Goal").
- Same language as the rest of the guide: the rows hang on the thread, the first row that is Available now looks like "Next on the route", rows that still need something use the dashed thread. Each row can be ticked done here.
- Every row is shown in full, spoilers included (Athos, 2026-10-20). The page says so in one line, so a player is not surprised.
- Home gets a small "Your goal" plate near "Next on the route". No header link.
- The Goal is kept on this device only and is not in the backup file. The Goal page says so in one line; "How saving works" on the Account page may add a row.

### Endings (`endings.html`, added 2026-12-22; no mockup, built from the Route's parts, awaits Athos's review)

- Short hero, then the Route layout: a rail ("On this run", "Endings reached N of 4", show everything) and one group per Ending on the thread, with the Region-heading style and ordinary entry rows.
- State beside the name: "You can reach it now", "N steps left", "Reached" (`--bronze`), "Closed on this run" (`--ember`). Under it, what reaching it closes, or what closed it.
- Before its Regions are Visited an Ending is "Ending N" and one hidden row.

### Search (every page, added 2026-12-22; no mockup, awaits Athos's review)

- A round-ended 44px button in the header; the icon alone under 375px. It opens a dialog in the page's own world, with the results as ordinary rows.

## 7. Copy rules

- English only. Sentence case. Plain verbs. No filler and no marketing.
- Say what the thing is or what happens: "Download backup", not "Export". An action keeps its name through the whole flow.
- Use the glossary words in the interface: Collectible, Task, Region, Route, Step, Available, Locked, Visited. Do not say "item", "zone", "unlocked" or "quest" for any of them.
- Errors say what happened and what to do next, with no apology and no vague wording. Example: "That file is not a Silksong Guide backup. Choose a file you downloaded from this page."
- Empty and locked screens give a direction, not a mood.
- Never invent game facts in interface text. Text about the game comes from `data/` only.

## 8. Accessibility and quality floor

- Everything works at 390px wide with no horizontal page scroll.
- Keyboard: every control reachable, visible focus ring, no focus traps.
- `aria-pressed` on the done toggles; live region (`aria-live="polite"`) for "Marked as done" style changes and sync status.
- Do not rely on color alone: done, next, blocked and missable each have a text or shape signal as well.
- Respect `prefers-reduced-motion`.
- Semantic landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, images with `alt` (decorative hero image uses `alt=""` because the Region name is the heading).

## 9. Images

Short version here; the full rules are in `docs/IMAGES.md`. Region pictures are 16:9, one per Region, drawn for this guide (`tools/make-backgrounds.mjs`), with a credit line in `heroCredit`. They are used at the top of the Region page, in its window on Home, and beside its rows on the Route and Rosaries pages.

**Backdrop.** Every page that is not a Region page and not Home has its own picture at the top (`img/backdrop/<page>.svg`, named in `SITE_BACKDROPS` in `js/render.js`), at full strength on the right and fading out under the title and toward the bottom. Home needs none: the windows are its picture. A Locked Region gets the shared barred gate, never its own picture. It is decoration (`aria-hidden`, `alt=""`), credited in the footer, and hidden for `prefers-contrast: more`, `forced-colors: active` and print. A Region whose picture is missing still renders: its page falls back to the default backdrop.

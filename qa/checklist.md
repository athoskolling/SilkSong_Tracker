# QA checklist: Silksong Guide V1

Owner: QA 2 (`qa-manual`). Source: `docs/DESIGN.md` sections 5 to 8, `docs/AGENT-PLAN.md` section 8 (V1 definition of done), `docs/CONTRACTS.md` sections 3 and 5.

Updated 2026-10-20 (fifth pass, full pass by QA 2): sections O to S added for the Phase 5 pages, the Route rule, the player choices and the backup rules (CONTRACTS sections 2, 3, 5; PHASE-5-FULL-TRACKER-PLAN done criteria); M-4 follows DESIGN section 4 (self-hosted fonts). Earlier: fourth pass, T23: N-10 follows Athos's Endings decision (four Endings in total, their data ships with the late-game batch, so V1 has none); the late-game check is N-18. Earlier: third pass (T22), where the wiki lines (N-13, N-14, N-15, N-17) follow the item 4 decision in `docs/PHASE-0-CHECKLIST.md`; no line assumes a draft script or bulk reading. Earlier still: second pass (T18). Lines whose behaviour the decisions of 2026-10-20 settled are changed here, with the decision named in the line. Results of each run are in `qa/reports/`, not in this file.

Each line is one checkable statement. **Fails as** is the severity if the line fails: **critical**, **major** or **minor**. A critical line that fails stops V1.

## How to run

- Serve from the repository root: `python3 -m http.server 8000`, then open `http://localhost:8000/`.
- Check each screen at **1280 px** and at **390 px** wide (browser device mode, touch off).
- Keyboard lines: use Tab, Shift+Tab, Enter and Space only. No mouse.
- Use `?data=sample` for the Locked, Not in the guide yet and two-Region states. Real data has one Region today. A new game means an empty browser profile (or cleared site data).
- Every line that changes Progress: check the stored value in the browser's localStorage key `silksong-guide:progress:v1` (or `silksong-guide:progress:sample:v1` in sample mode).

## Marks used in this list

- **Athos**: needs a real person with a real account, a second device, the published site, or a wiki page compared by hand. Not run by an agent.
- **wiki by hand**: compares an entry or a Region with its main wiki page (hollowknight.wiki). Athos does it himself, in his browser, one page at a time, as decided in `docs/PHASE-0-CHECKLIST.md` item 4 (2026-10-20). Rules: no agent fetches hollowknight.wiki (it answers bots with HTTP 403) or Fextralife (its terms forbid automated access); nobody reads the wiki in bulk; no draft script runs. QA 2 may run only the web search steps a line names: it searches, and it does not open a hit. A hit goes into the report for Athos to read by hand. Other guides are for cross-checking a fact, never the text we rewrite.
- **decision**: the spec does not settle the behaviour. The line cannot pass until the orchestrator (with Athos) decides; see `qa/reports/` for the open question number.
- **decided**: the behaviour is settled by a decision recorded in `docs/DESIGN.md` or `GLOSSARY.md` (2026-10-20 or earlier). The line is checked against that decision.

---

## A. Home (`index.html`)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| A-1 | Hero reads "Every collectible. Every ending." and the line from DESIGN section 6. | Open `/`. Compare the words. | major | |
| A-2 | "Next on the route" plate shows the first Step that is not done and is Available, with its Region, "Step N", one line of `how`, and the actions "See the whole route" and "Open <Region>". | New game: plate points at the first Step. Mark it: plate moves on. | major | |
| A-3 | "Holding you up" lists only missing requirements that block an entry or a Region, each with "Blocks ..." text, and a "See everything on the route" link. | Sample data: mark some entries and compare with DESIGN section 6. | major | |
| A-4 | "Your thread": Collectibles "N of M" and Tasks "N of M", each with a needle bar (`role="progressbar"`, `aria-valuenow`). Tasks never count in the Collectibles total. | Mark one Task and one Collectible. Counts move as expected. | major | |
| A-5 | "Your thread" also shows Collectibles by type ("Ability 2 of 3" style). | Sample data with several types. | minor | |
| A-6 | Regions appear one card per Region in `order`, each in one state with its label: Complete, Visited, Available, Locked ("Needs ..." and "Its entries stay hidden."), or Not in the guide yet ("Its entries ship in a later batch."). | Sample data after some marking shows all five. | major | |
| A-7 | The card that holds the next Step says "Next on the route is here". | Compare with the plate. | minor | |
| A-8 | New game: totals read "0 of N"; no example progress appears anywhere. | Empty profile; open `/`. | major | |
| A-9 | Every link on Home leads to a page that exists. | Click each link (Route included). | major | |
| A-10 | The "next" plate shows the name and `how` of the next Step even when its Region has not been Visited (the next Step is always shown on Home and Route). | Look at what the plate shows for a Step in an unvisited Region. | major | decided (2026-10-20, Q1 closed) |

## B. Region, Available or Visited (`region.html?id=`)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| B-1 | New game, Available Region: entries are hidden behind "Its entries stay hidden" and "They appear once you visit the region. Turn on show everything if you want to read ahead.", with the Visited switch. | Empty profile; open `region.html?id=moss-grotto` (real) or `sample-region-a&data=sample`. | major | |
| B-2 | Entries appear in Step order; each shows name, "Step N", type, Sub-area when present, `how`, and a requirement line ("Needs ..." or "Needs ..., done"). | Visit the Region; read the list. | major | |
| B-3 | Marking an entry (mouse or Enter/Space) turns its mark bronze and filled, sets aria-pressed to true and announces "Marked as done: <name>". | Mark one entry. | major | |
| B-4 | Unmarking deletes the entry's id from `done` (CONTRACTS section 1). The storage key stays, with empty maps. | Mark, unmark, read localStorage. | major | clarified 2026-10-20 (the line used to say "the key is deleted when nothing is left") |
| B-5 | Marking any entry in the Region sets the Region Visited (Visited switch on, entries stay shown). | Empty profile: mark a Task first. | major | |
| B-6 | Switching Visited off by hand keeps entries shown when something in the Region is done. | Mark an entry; switch Visited off. | minor | |
| B-7 | Marking an entry that is not Available is allowed; its line changes to "Needs X, done" once X is done. | Mark a locked entry; then mark its requirement; read the line. | major | |
| B-8 | Exactly one entry carries "Next on the route" with the stitched plate: the lowest Step that is not done and is Available. | Empty profile on Sample Region A: "Sample ability". | major | |
| B-9 | "Your thread here": "Collectibles N of M" (Tasks excluded) and "Tasks N of M", each with a needle bar. | Mark one Task and one Collectible. | major | |
| B-10 | A missable entry shows "Can be missed" and its note. | Sample Region B, "Sample charm". | major | |
| B-11 | "Show everything, spoilers included" reveals entries; switching it off hides them again; it starts off after a reload. | Toggle; reload. | minor | |
| B-12 | Hero: the Region name is the only h1; title "<Region> \| Silksong guide"; summary as intro; the decorative image has `alt=""`; its credit is in the footer. | Sample Region A. | major | |
| B-13 | A Region with no hero image shows the plain gradient, no broken image and no credit line. | Real data: Moss Grotto. | major | |
| B-14 | A Region that is Available with no entries shows "Not in the guide yet". | Sample Region C after `sample-ability` is done and `sample-boss` is marked in Region B. | major | |
| B-15 | An unknown or missing `?id=` shows "Region not found" with links to each Region, not a blank page. | `region.html?id=nope` and `region.html`. | minor | |
| B-16 | Page title is "<Region> \| Silksong guide". | Read the tab title. | minor | |

## C. Region, Locked (requirements not met)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| C-1 | The intro reads "Locked. You cannot enter yet. Finish what is below and this region opens." instead of the summary. No hero image. | Sample Region B, empty profile. | major | |
| C-2 | Before "Show everything", the page shows only the Region name and what is missing: no summary and no names or `how` of the Region's own entries. | Read the page text before toggling. | major | |
| C-3 | Missing requirements are listed in Step order, each with its Region, its type and a state ("Not done yet", or "Collected" / "Done" once done), and a "Go to <Region>" link. | Sample Region B: "Sample ability" with "Go to Sample Region A". | major | |
| C-4 | The Region itself is the last row: "Opens when the steps above are done." | Same page. | minor | |
| C-5 | The side plate says "Its entries stay hidden" and offers only the "Show everything" switch (no Visited switch). | Same page. | minor | |
| C-6 | "Show everything" reveals the Region's entries, each with its requirement line in order ("Needs A, B and C"). | Sample Region B, toggle on. | major | |
| C-7 | Names of requirements that sit in another Region are shown, with their Region (decided F3, 2026-10-20). The Region's own entries stay hidden. | Sample Region B with Sample Region A not Visited: "Sample ability" shows; the `how` of Sample Region B's own entries does not. | major | decided (2026-10-20, Q2 closed) |
| C-8 | When the requirement is marked done, the Region opens (summary as intro, hero image if any, entries hidden until Visited) with no other action. | Mark "Sample ability" in Region A; open Region B. | major | |
| C-9 | A chain of requirements is walked and listed in Step order (the whole chain, not only the last step). | Sample Region B, "Needs Sample ability, Sample key, Open the sample door and Sample shard" on "Sample charm". | major | |

## D. Route (`route.html`)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| D-1 | Title "Route" and the intro "Every step across all regions, in order. Anything waiting on something else shows what it needs." | Open `route.html`. | major | |
| D-2 | Steps are grouped under Region headings ("Steps 34 to 40", "Open region") and stay in Step order. | Real and sample data. | major | |
| D-3 | "Only what I can do now" and "Hide finished steps" filter the list and combine. | Toggle each; both on. | major | |
| D-4 | "Holding you up" sits to the right on desktop and above the list on a phone. | 1280 px and 390 px. | minor | |
| D-5 | A "Can be missed" flag on missable steps, with the reason in the body. | Sample data. | major | |
| D-6 | A "Choice point" marker appears only where the data says so. | Data with no choice point: no marker. | minor | decision: the marker is not built and its data rule is open (CONTRACTS section 8) |
| D-7 | Legend at the bottom: "A bead is a collectible ..." text, as in DESIGN section 6. At 390 px the rail moves above the list, so the legend is above the list too: the decision is which one wins. | Scroll to the end at 1280 px; read the position at 390 px. | minor | decision: legend position on a phone (Q8, new 2026-10-20) |
| D-8 | Route entries from a Region not yet Visited show as a count ("N entries hidden until you visit this region"); the next Step is always shown (DESIGN section 6, decided 2026-10-20). | Sample data, empty profile. | major | decided (2026-10-20, Q1 closed) |

## E. Account, signed out (`account.html`)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| E-1 | One h1, "Account and backup", with the intro "Your progress is saved on this device. Sign in to keep it in sync everywhere." | Open the page. | major | |
| E-2 | "Sign in to sync" plate: "Continue with Google", the email field labelled "Or get a sign-in link by email", and "Email me the link". "Continue with GitHub" is hidden until GitHub sign-in is enabled (known deviation, see report). | Read the plate. | major | |
| E-3 | Empty address: message "Enter your email address first." | Press "Email me the link" with the field empty. | minor | |
| E-4 | Invalid address: the message says what happened and what to do next. | Enter `ab`, press Enter. | minor | |
| E-5 | "Continue with Google" opens Google sign-in and returns signed in. | Real account. | major | Athos |
| E-6 | Email link: the link is sent; opening it on the same device signs in. | Real address. | major | Athos |
| E-7 | Link opened on another device: the page asks for the address, then finishes sign-in. | Real address, second browser. | major | Athos |
| E-8 | Sign-in service unreachable: the rest of the site still works and the plate gives a message with a next step. | Block gstatic in devtools; click Google. | major | |
| E-9 | "Download backup" saves `silksong-guide-backup-YYYY-MM-DD.json` with `done`, `visited`, `updatedAt`, `dataVersion` and no `syncedUid`. | Mark an entry; download; read the file. | major | |
| E-10 | "Add a backup file" adds what the file has and never removes progress; the message says how many were added. | Add a file with one extra entry; check that nothing was lost. | critical | |
| E-11 | A file that is not a backup is refused with "That file is not a Silksong Guide backup. Choose a file you downloaded from this page." and Progress is unchanged. | Add a text file. | major | |
| E-12 | "Start a new run" opens a plate with "Clears your progress on this device ..." and "This clears all your progress on this device. It cannot be undone." and the buttons "Download backup first", "Clear my progress" and "Cancel". Cancel keeps everything; Escape closes the plate and returns focus to the button. | Open the plate; press Cancel, then open it again and press Escape. | major | |
| E-13 | "Clear my progress" empties this device; Region pages then show nothing marked and no Region Visited. | Clear; open a Region. | major | |
| E-14 | "How saving works" shows three rows: On this device, In your account, When they differ. | Read the section. | minor | |
| E-15 | "Guide data" shows the data version and the number of Regions, read from `data/`. | Compare with `data/regions.json`. | minor | |
| E-16 | Footer line reads "Saved on this device." when signed out. | Read the footer. | minor | |
| E-17 | The start thread does not cross the intro's text at 1280 px or at 390 px. | Look at the intro line on both widths. | minor | |
| E-18 | Hero art: the Account hero and the Locked Region hero are the plain gradient (decided F9, DESIGN section 5, 2026-10-20). The pictures in DESIGN `05` and `03` are not built. | Compare with the PNGs. | minor | decided (2026-10-20, Q4 closed) |

## F. Account, signed in (Athos)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| F-1 | "Your account" plate: "Signed in as <email>", "Synced with your account at HH:MM.", "Sign out", and "Signing out keeps your progress on this device." | Real account. | major | Athos |
| F-2 | First sign-in shows "Progress combined" with the counts; the text says that nothing was removed. | First sign-in with progress on both sides. | major | Athos |
| F-3 | "Start a new run" says "on this device and in your account" and "Clear my progress" removes the cloud copy. | Signed in. | major | Athos |
| F-4 | Signing out, then signing in as another account on the same device, does not carry the first account's Progress into the second. | Two real accounts. | critical | Athos |

## G. Phone (390 px wide)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| G-1 | No horizontal scroll and no element past the 390 px edge on Home, Region (Available and Locked), Route, Account signed out and signed in. | Scroll sideways; or measure with the page's script. | major | |
| G-2 | Region hero is 380 px tall with the slanted edge; the title is smaller and nothing is clipped. | Sample Region A at 390 px. | minor | |
| G-3 | Entry marks have a hit area of at least 44 by 44 px. | Measure a mark button. | major | |
| G-4 | The keyboard focus ring on an entry mark is fully visible (not cut off at the left edge). | 390 px, Tab to the first entry mark. | major | |
| G-5 | Totals plate position on a phone: after the list (DESIGN section 6 text, decided F7, 2026-10-20). | Read the order at 390 px. | minor | decided (2026-10-20, Q3 closed) |
| G-6 | Start thread does not cross the intro text on Region or Account. | Look at both pages. | minor | |

## H. Progress and backup (theme)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| H-1 | New game starts empty: nothing marked, no Region Visited, no localStorage key. | Empty profile; open a Region and Account. | major | |
| H-2 | Mark and unmark survive a reload. | Mark; reload; unmark; reload. | critical | |
| H-3 | Stored Progress has `done`, `visited`, `updatedAt` (number) and `dataVersion`; `syncedUid` is absent while signed out. | Read localStorage after a change. | major | |
| H-4 | Progress survives closing and reopening the browser. | Close the browser; reopen the page. | major | run in the second pass (2026-10-20) |
| H-5 | An exported file imports back into an empty profile and gives the same Progress. | E-9, then import into a new profile (E-10). | critical | |
| H-6 | Import is a union: it never removes a done or visited mark, and the message counts match. | Import a file with fewer entries than the profile has. | critical | |
| H-7 | A rejected file leaves Progress unchanged. | E-11 with Progress set. | major | |
| H-8 | Ids that no longer exist in `data/` are kept in Progress, not dropped. | Store an unknown id; reload; read storage. | minor | |
| H-9 | Using `?data=sample` never writes sample ids into the real Progress; sample mode writes only `silksong-guide:progress:sample:v1` (decided, T16 and T17). | Mark a sample entry; open a real page; read storage. | minor | decided (2026-10-20, Q5 closed) |
| H-10 | Local Progress survives a failed cloud write (signed in or with the cloud blocked): local change stays and the sync line says so. | Block the Firestore host and mark an entry. | critical | Athos for the signed-in case |

## I. Sign-in and sync between two browsers (Athos)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| I-1 | Sign in on browser A with Progress; sign in on browser B with the same account: B shows A's Progress without a reload. | Two browsers, one account. | critical | Athos |
| I-2 | A change made on B appears on A without a reload. | Mark an entry on B; watch A. | major | Athos |
| I-3 | First sign-in union: an entry marked on device X while signed out and an entry in the cloud from device Y are both kept. | Two devices, one signed out. | critical | Athos |
| I-4 | After the first sign-in the newer whole copy wins (ADR 0001). The page does not claim more than that. | Two devices editing in turn. | major | Athos |
| I-5 | Cloud error (rules deny or network off): local Progress keeps working and the sync line says so, with the next step. | Block the cloud after sign-in. | critical | Athos |
| I-6 | "Start a new run" on A deletes the cloud copy; B that still holds the old run writes it back on its next change. The page does not promise that a new run clears every device. | Two devices. | major | Athos |
| I-7 | Firestore rules: a signed-in user reads and writes only their own document; nothing else is reachable. | Emulator tests (QA 1); published rules check (Athos). | critical | Athos |

## J. Spoilers and Visited (theme)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| J-1 | An Available Region that is not Visited hides its entries until Visited, a mark, or "Show everything". | Empty profile. | major | |
| J-2 | Visited is set by hand (switch) and automatically (marking any entry); the switch shows the state. | Both paths. | major | |
| J-3 | Marking an entry out of order is allowed and the guide says what it needed. | B-7. | major | |
| J-4 | Locked Regions hide their own entries and summary (C-2). | C-2. | major | |
| J-5 | Requirement names from unvisited Regions are shown (decided F3); the Region's own entries stay hidden (C-7, A-10, D-8). | C-7. | major | decided (2026-10-20, Q2 closed) |

## K. Accessibility (theme)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| K-1 | Every control on Home, Region, Route and Account can be reached with Tab, in a sensible order. | Tab through each page. | major | |
| K-2 | Every Tab stop shows a visible focus ring (2px, silk, 3px offset). | Tab through each page; check the ring. | major | |
| K-3 | No keyboard trap: Tab leaves the page after the last control. | Tab past the end. | major | |
| K-4 | Enter and Space operate entry marks and switches; focus stays on the same control after a change. | Mark with Enter; toggle a switch with Space. | major | |
| K-5 | Entry marks have `aria-pressed` ("true" or "false") and the entry name as their accessible name. | Read the DOM. | major | |
| K-6 | The live region announces "Marked as done", "Marked as not done" and "could not be saved" messages; the sync line is `role="status"`. | Read the DOM and the announcements. | major | |
| K-7 | One h1 per page; landmarks header, nav (labelled Main), main and footer. | Read the DOM. | minor | |
| K-8 | The decorative hero image has `alt=""`; any other image has alt text. | Read the DOM. | minor | |
| K-9 | No state is carried by colour alone: done (solid bronze mark against the hollow one, the shape DESIGN section 8 accepts), next (ring and "Next on the route"), blocked (dashed mark and "Needs ..."), missable ("Can be missed"). The Region row has no word "Done". | Look with colour ignored. | major | wording clarified 2026-10-20 |
| K-10 | Body text and labels reach 4.5 to 1 contrast against their background. | Compute from the tokens (report, table of pairs). | major | |
| K-11 | Focus rings, bead and knot borders, the thread and the switch reach 3 to 1 against their background. Accepted below 3 to 1 (DESIGN section 3, 2026-10-20): ivory plate border (30%), next-step plate border (silk 60%), the empty Region card border, the bar track, the switch track when off. | Compute from the tokens. | minor (decorative) / major (focus ring) | accepted pairs decided (F8, 2026-10-20) |
| K-12 | With `prefers-reduced-motion: reduce`, the start thread does not animate and no transition runs. | Emulate the setting; read the computed animation. | major | |
| K-13 | Text can be enlarged to 200 percent without losing content or controls. | Browser zoom 200 percent on each page. | major | run in the second pass (2026-10-20), approximated by viewport width |
| K-14 | Hero title and intro reach 4.5 to 1 over the image (the title, as large text, 3 to 1). | Sample the image pixels behind the text. | minor | run in the second pass (2026-10-20) |
| K-15 | The page works with a screen reader (names, states and live messages read correctly). | Screen reader on Region and Account. | major | Athos |

## L. Copy and glossary (theme)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| L-1 | The glossary words appear for their meaning: Collectible, Task, Region, Route, Step, Available, Locked, Visited, Progress. | Read the copy. | minor | |
| L-2 | "item", "zone", "unlocked", "quest", "explored", "discovered" and "disabled" are not used for these; "save" is not used as a noun for Progress (the verb is fine). | Search the copy. | minor | decided (GLOSSARY and F10, 2026-10-20: "saved" as a verb is fine; Q6 closed) |
| L-3 | Sentence case; no all-caps labels. | Read each screen. | minor | |
| L-4 | Errors say what happened and what to do next, with no apology. | Trigger each error (E-3, E-4, E-8, E-11). | minor | |
| L-5 | Interface copy for each state matches DESIGN section 6 wording. | Compare with the PNG for each screen. | minor | |
| L-6 | Text about the game comes only from `data/`; no game facts in interface code. | Read the interface files. | major | |
| L-7 | The sample banner ("Sample data. Not guide content.") appears only with `?data=sample`. | Open a real page and a sample page. | minor | |

## M. Links, relative paths and GitHub Pages

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| M-1 | No root-absolute paths (`href="/..."`, `src="/..."`, `url(/...)`, fetch of `/...`) in HTML, CSS or JS. | Search the repository. | major | |
| M-2 | Every internal link and every asset resolves to an existing file. | Check each `href` and `src`. | major | |
| M-3 | The site works from a sub-path (`/<repository>/`): Region and Account load with no 404 for CSS, JS or data. | Copy the site under a folder and serve it; load both pages. | major | |
| M-4 | Scripts come only from the site, and from the Firebase SDK at one pinned version (only `js/firebase.js` imports it). Fonts are self-hosted from `css/fonts/` (DESIGN section 4, 2026-10-20); the Google Fonts links in `docs/design/mockups/` are mockup-only. | Read the script and link tags; list network hosts. | major | |
| M-5 | No console errors and no failed requests on load (favicon counted until M-6 is fixed). | Devtools log on each page. | major | |
| M-6 | A favicon is served or linked, so no 404 for `/favicon.ico` on every load. | Server log. | minor | |
| M-7 | The published site serves the same pages and sign-in works on its domain. | Open the published address; sign in. | major | Athos (pages part run in the second pass) |
| M-8 | Home and Route link only to pages that exist (A-9, D-1). | Click every link. | major | |

## N. Data attribution and data checks (theme)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| N-1 | Every entry has `name`, `kind`, `type`, `regionId`, `how`, `requires`, `step` and `source`. | Read `data/items.json` (or run the validator). | major | |
| N-2 | `dataVersion` is equal in all three files; ids are slugs and unique across the three files. | Read the files. | major | |
| N-3 | `requires` and `conditions` hold entry ids only. | Read the files. | major | |
| N-4 | `step` is a unique integer across all entries. | Read the files. | major | |
| N-5 | `missable: true` has a `missableNote`. | Read the files. | major | |
| N-6 | Each hero image has `heroCredit`, ends in `.jpg` or `.png` and the file exists. | Read the files; check the path. | major | |
| N-7 | No `how` is over 300 characters (the validator warns; a long text may be pasted wiki text). | Count characters. | minor | |
| N-8 | `node scripts/validate-data.js` passes, and `node scripts/validate-data.js data/sample` passes. | Run both. | critical | |
| N-9 | No cycle in `requires` (validator rule; the requirements tests cover the cycle function). | Run `node --test tests/`; run the validator. | major | |
| N-10 | In V1, `data/endings.json` is valid JSON with an integer `dataVersion` and an empty `endings` array. | Read the file: `endings` is `[]`. Run `node scripts/validate-data.js` (N-8). | major | Decided 2026-10-20 (Athos): V1 has no Ending data. Replaced by N-18 when the late-game batch ships. |
| N-11 | No `sample-` id appears in `data/`. | Search `data/`. | major | |
| N-12 | Data sources and attribution are shown in the interface: the footer attribution line and a link to each shown entry's `source` (decided Q7, 2026-10-20, T15). | Read the footer; look for a link to each entry's source. | major | |
| N-13 | Each entry's `how`, `requires`, `missable`, `step` and `source` agree with the entry's main wiki page. | Athos opens that page in his browser and compares the entry by hand, one page at a time. If no wiki page covers the entry, he says so in the report. QA 2 does not run this. Open question Q9 (`step`) and Q10 (`source` on other sites). | major | Athos. Wiki by hand (item 4, 2026-10-20) |
| N-14 | Region summaries and Region requirements agree with the main wiki page for that Region. | Athos opens the Region page in his browser and compares the summary and the `requires` by hand. QA 2 does not run this. `regions.json` has no `source` field, so the report names the page used (open question Q11). | major | Athos. Wiki by hand (item 4, 2026-10-20) |
| N-15 | Text is in our own words; no sentence is pasted from the wiki. | Athos reads each `how` and Region `summary` next to its main wiki page and judges by hand. QA 2 first pass, by search only: for each `how` and summary, search one exact phrase of 6 to 8 words from its middle, in quotation marks, and note the entry id, the query and any hit address. A hit is a flag, not a verdict. Search finds exact matches only, so no hit does not show that the text is ours. The report does not copy the matching text; it names the id and the address, and Athos reads the hit by hand. | major | Athos. Wiki by hand; QA 2 runs the search pass |
| N-16 | Each entry's `source` links to a page about that entry, not only to its Region's page. | Read the URLs. | minor | Athos decides |
| N-17 | Per batch, at least 10 percent of entries (rounded up) and never fewer than 5, spread across Regions, are checked against the main wiki. | Athos picks the entries and checks each one by hand (the N-13 method). QA 2 records the picked ids, the count per Region, the batch's entry count and the batch total in `qa/reports/`. A batch with fewer than 5 entries cannot meet the minimum: open question Q12. | major | Athos picks and checks. QA 2 records the picks. Wiki by hand (item 4, 2026-10-20) |
| N-18 | Four Endings are stored, each with `conditions`, `locksOut` and `source`, and each condition is an existing entry in `items.json`. | Not run in V1. When the late-game batch ships: read `data/endings.json`, count four Endings, and find each condition's id in `data/items.json`. | major | Not run in V1. Replaces N-10 when the late-game batch ships (decided 2026-10-20, Athos). |

---

## O. Trackers (`trackers.html`, Phase 5)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| O-1 | Six tabs (Crests, Tools and Skills, Abilities, Equipment, Mementos, Keys and key items) in a `tablist` with an accessible name; one tab selected, `tabindex` 0. Each tab's "done of total" is its hand count: at dataVersion 9, 18, 58, 11, 18, 7, 7 with nothing marked. | Count the entries by type in `data/items.json`; compare. | major | |
| O-2 | Arrow Left and Arrow Right move the selection and the focus, and wrap at the ends. | Keyboard only. | minor | Home and End are not implemented; optional in the ARIA pattern. |
| O-3 | A tab's total counts every entry in it, counted or not. Marking an entry moves only its tab; the Home headline does not move for a tracked-only entry. | Mark a Tool, then a Memento; read Home. | major | |
| O-4 | An entry with `counts: false` carries "Not counted" on its row. | Mementos tab. | minor | |
| O-5 | The Hunter Crest can be ticked on the Crests tab (Route rule, section 7). | Crests tab; tick it; the tab reads 1 of 18. | major | |
| O-6 | Entries of Regions that are not Visited are hidden here too, until "Show everything" is on. | Trackers, empty profile. | major | |
| O-7 | Every type is on one tab. Types on no tab are listed in the handoff (CONTRACTS section 8, open). | Count the entries on no tab. | major | Open decision: 51 counted Collectibles and 25 Tasks have no tab today. |
| O-8 | Relics and Mementos are kept apart (glossary); a Memento total is not inflated by Relics. | Read the Mementos tab. | minor | |
| O-9 | Keys and key items: the label avoids "item" (glossary). | Read the tab label. | minor | |

## P. Rosaries (`rosaries.html`, Phase 5)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| P-1 | "Still needed" is the sum of the prices of the priced entries not marked bought: 14,100 for 44 entries at dataVersion 9; 1,000 for 7 entries in `data/sample`. | Sum the `price` fields by hand. | major | |
| P-2 | "Buyable now" is the sum over the priced entries that are Available: 500 (real), 210 (sample). | Read Available from the Region cards. | major | |
| P-3 | "Next to buy" is the first buyable priced entry in route order; "Nothing you can buy yet" when none. | Mark the first; read the page. | major | |
| P-4 | Marking "bought" goes through the entry's id in `done`. Progress holds no Rosaries number: its keys are `done`, `visited`, `updatedAt`, `dataVersion`. | Read localStorage after a mark. | critical | ADR 0005. |
| P-5 | No Shell Shards number is shown until Athos confirms the reading (P5-17). | Read the page. | minor | Absent is correct today. |

## Q. Builds (`builds.html`, Phase 5)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| Q-1 | Only Crests marked done are offered. A Crest without `slots` reads "Not in the guide yet" and has no Save control. | Real data: every Crest has no `slots` today. | major | |
| Q-2 | Slots per colour = `slots` + opened (capped at `slotsMax` − `slots`) + `grantsSlots` of done entries. Sample Crest one: 1 red, 1 blue, 1 white; blue opens up to 1. | `data/sample`; step the opened slots. | major | |
| Q-3 | Tools offered per colour are the owned Tools with that `toolColor`; Silk Skills under white; a Tool without `toolColor` is not offered; an upgrade counts as its base. | Sample: "Tools and Silk Skills you own: 4". | major | |
| Q-4 | A saved Build survives a reload; the Crest's opened slots survive too; "Remove saved Build" deletes only the Build. | Save; reload; remove. | major | |
| Q-5 | A saved Build that no longer fits shows each problem and removes nothing. | Unmark a Tool in a saved Build. | major | |
| Q-6 | Game facts in the Build copy come from `data/`, not from interface code (L-6). | Read the rail and "Opened slots" copy. | major | |
| Q-7 | A Build saved on one device appears on the other after sync. | Two devices (Athos; the rehearsal is QA 1 / P5-22). | major | Athos |

## R. The Route rule (Phase 5)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| R-1 | The Route page lists exactly the entries `routeIds` returns: 155 with the real data, 25 with the sample. | "Show everything" on; count the rows. | major | |
| R-2 | "Next on the route" is Moss Mother, then Silk Spear; it is never an entry off the Route; ticking Steps in order reaches the last one. | Walk the Route in the UI. | major | |
| R-3 | A Region card is Complete when every Route entry in it is done (Tasks included). | Check the card at each Region's last Route entry. | major | |
| R-4 | "Everything on the route is done" appears on Home when every Route entry is done. | Mark the whole Route. | minor | |
| R-5 | "Holding you up" never lists an entry off the Route. | Read the list with nothing done. | major | |
| R-6 | An entry off the Route reads "Not on the route" on its Region page, in place of "Step N". | Hunter Crest on Moss Grotto. | minor | |

## S. Player choices and backups (Phase 5, ADR 0006)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| S-1 | A backup file has `crestSlots` and `builds` when they are set, and no `syncedUid`. | Set them; download; read the file. | major | |
| S-2 | A backup made before Phase 5 (four keys) imports; the Phase 5 fields it does not have stay absent in Progress. | Import a four-key file over a Progress that has Builds. | critical | "Missing is not empty", CONTRACTS section 1. |
| S-3 | A file with a malformed Phase 5 field is refused whole, with the file message, and adds nothing. | A `crestSlots` value of `"two"`. | major | |
| S-4 | Import never replaces a Build saved here; opened slots take the larger number; the message counts the additions. | Import a file with a second Build for the same Crest. | major | |
| S-5 | "Start a new run" writes `crestSlots` {} and `builds` {}, so a saved Build is gone. | Save a Build; start a new run; read storage. | major | |
| S-6 | `shellShards` is built only when Athos confirms the reading. Until then the field is absent everywhere. | Read `js/progress.js`. | minor | Checked absent on 2026-10-20. |
| S-7 | The new fields survive two devices (sync rehearsal, P5-22). | Emulator rehearsal. | major | QA 1 / Athos. |

## T. Endings, search and offline (2026-12-22)

| ID | Check (expected) | How to check | Fails as | Note |
|---|---|---|---|---|
| T-1 | A new run shows "Ending 1" to "Ending 4" and no Ending name anywhere. | Read `endings.html` and Home with nothing done. | critical | Spoiler |
| T-2 | A "Choice point" comes before Grand Mother Silk, Soul Snare while an earlier Ending is still open, and is gone when none is. | Route page, with and without the two earlier fights done. | major | |
| T-3 | With Soul Snare done and the earlier fights not done, "Next on the route" is an Act 3 step and both fights read "Closed on this run". | Home, Route, Endings. | critical | |
| T-4 | Search never names an entry in a Region not Visited unless its whole name is typed; it says how many it left out. | `/`, then a common word. | critical | Spoiler |
| T-5 | Search works by keyboard alone; Escape closes it and focus returns. | `/`, type, Tab, Enter, Escape. | major | |
| T-6 | After one visit with a connection every page opens without one, and a tick made then is still there. | Airplane mode on a real phone. | major | Athos |
| T-7 | After a new version is published, one reload with a connection shows it. | Publish, reload. | critical | Athos |

---

## Not in this checklist

- Firestore rules tests in the Emulator (QA 1 runs them; `tests/firestore-rules.test.js`).
- The published rules and the deploy (Athos only).
- Screen reader behaviour beyond the DOM attributes (K-15 is Athos).

## Open questions this checklist depends on

Closed on 2026-10-20 (decisions recorded in `docs/DESIGN.md`, `GLOSSARY.md` and `docs/PROGRESS-LOG.md`):

- **Q1** (closed): the next Step always shows its name and `how`, also in a Region not Visited; the rest of an unvisited Region is a count on the Route. (A-10, D-8.)
- **Q2** (closed): requirement names from other Regions show on Locked pages and in "Needs" lines (F3); a Region's own entries stay hidden. (C-7, J-5.)
- **Q3** (closed): on a phone the totals plate comes after the entry list (F7). (G-5.)
- **Q4** (closed): plain gradient heroes on the Locked and Account pages (F9). (E-18.)
- **Q5** (closed): sample mode uses its own Progress key (T16, T17). (H-9.)
- **Q6** (closed): "saved" as a verb is fine for Progress (F10, GLOSSARY). (L-2.)
- **Q7** (closed): a footer attribution line and a Source link per shown entry (T15). (N-12.)
- **Item 4** (decided 2026-10-20, `docs/PHASE-0-CHECKLIST.md`): no draft script; wiki comparisons are done by Athos by hand; agents never fetch hollowknight.wiki or Fextralife. (N-13, N-14, N-15, N-17.)
- **Endings** (decided 2026-10-20 by Athos): four Endings, not five. Their data ships with the late-game batch, so V1 `data/endings.json` holds an empty `endings` array. (N-10 in V1; N-18 when the batch ships.)

Still open:

- **Q8** (new): on a phone, is the legend ("A bead is a collectible ...") at the bottom of the page (DESIGN section 6 Route text) or above the list with the filter rail (DESIGN section 6 "rail above the list on a phone")? (D-7.)
- **CONTRACTS section 8**: what the three `spoiler` levels mean (assumed: hidden-until-Visited only).
- **N-16**: `silk-spear`'s Source points at the Moss Grotto Region page, not an entry page (Athos decides).
- **Q9** (new, 2026-10-20, N-13): the wiki gives no Route position, so `step` cannot be compared with it. Proposal: N-13 compares `how`, `requires` and `missable` with the wiki, and `step` is checked against the Route Athos wrote (N-4). Athos decides.
- **Q10** (new, 2026-10-20, N-13 and N-16): `moss-mother` links `source` to a Fextralife page, and `silk-spear` to the Moss Grotto Region page on Fextralife. The item 4 decision names the main wiki as the page to compare with. Athos decides whether these links change; the change to `data/` is dev-a's (owner of `data/*.json`).
- **Q11** (new, 2026-10-20, N-14): `regions.json` has no `source` field (CONTRACTS section 1), so a Region has no recorded page to compare with. Proposal: the report names the wiki page used for each Region; a Region `source` field would be a contract change for the orchestrator. Athos decides.
- **Q12** (new, 2026-10-20, N-17): a batch with fewer than 5 entries cannot meet "never fewer than 5". Proposal: check every entry in that batch. Athos decides.

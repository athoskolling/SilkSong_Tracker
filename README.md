# Silksong Guide

A progress guide for Hollow Knight: Silksong, built for finishing the game at maximum completion: collect everything and reach every ending. Follow the Route, mark what you finished and see what is still missing. It works without an account, saves in your browser first and can sync between devices through a login.

**Status: the site is built and covers all three acts** (28 Regions, 238 entries, four Endings). It has the Route, a page per Region, Trackers, Rosaries, a Build picker, a Goal, the Endings and search, with Progress saved in the browser, backup files, and sign-in with sync (rehearsed against the Firebase Emulators; the check on two real devices is pending). It also opens without a connection after the first visit. The Act 2 and 3 facts rest on search results and still need a check against the wiki. See `docs/AGENT-PLAN.md` for the phases and `docs/PROGRESS-LOG.md` for what happened so far.

This is an unofficial fan project. It is not affiliated with or endorsed by Team Cherry. Hollow Knight and Silksong are Team Cherry's. Game screenshots shown on the site are credited to them (see `docs/IMAGES.md`). Guide content is written in our own words from the game's wiki and other references, each entry linking to its `source`.

## What is in the repository

| Path | What |
|---|---|
| `docs/STRUCTURE.md` | vision, decisions, scope, folders, data model |
| `docs/AGENT-PLAN.md` | who does what, file owners, phases, definition of done |
| `docs/CONTRACTS.md` | function contracts and data shapes |
| `docs/DESIGN.md`, `docs/design/` | the visual design: written contract, PNG screens and HTML mockups |
| `docs/IMAGES.md` | image rules and credits |
| `docs/PHASE-PROMPTS.md`, `docs/PHASE-0-CHECKLIST.md` | how each phase starts and what the owner must do |
| `docs/adr/` | architecture decisions |
| `GLOSSARY.md` | project vocabulary |
| `CLAUDE.md`, `.claude/` | instructions, agents and rules for Claude Code |
| `*.html`, `css/`, `js/`, `sw.js`, `manifest.webmanifest` | the site (`sw.js` keeps the offline copy; `css/fonts/` holds the self-hosted fonts and their licenses) |
| `data/` | guide content: Regions, entries and Endings |
| `tests/`, `scripts/validate-data.js` | `node:test` tests and the data validator |
| `tools/` | `sync-rehearsal.mjs`: two-device sync rehearsed against the Firebase Emulators |
| `qa/` | the QA checklist and reports |
| `firebase/` | Athos's copy of the Firestore rules published in the console |
| `docs/PROGRESS-LOG.md` | what was done, task by task |
| `data/sample/` | invented sample data for tests and layout work; not guide facts |
| `athos-notes-pt-br/` | the original Portuguese planning notes |

## Working with Claude Code

```
claude --agent orchestrator
```

The orchestrator reads the docs, reports the state of Phase 0 and asks which phase to start. Ready-made prompts for each phase are in `docs/PHASE-PROMPTS.md`.

## Running the site

The site is static. From the repository root:

```
python3 -m http.server 8000
```

Open `http://localhost:8000/` (add `?data=sample` to any page to see the invented sample data; it never syncs). Tests: `node --test "tests/*.test.js"`. Data check: `node scripts/validate-data.js`. GitHub runs both on every pull request. The offline copy is off on your own computer; add `?offline` to try it. A new page, script or stylesheet must be listed in `sw.js` (a test says so). Rules tests and the sync rehearsal need the Firebase Emulators; the commands are in `CLAUDE.md`.

## Stack

Plain HTML, CSS and JavaScript. No framework and no backend of our own. Firebase Auth and Firestore (the site's own Firebase project) for sign-in and sync. GitHub Pages for hosting.

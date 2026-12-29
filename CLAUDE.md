# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

Interactive revision apps for Singapore O-Level E-Math (4052), Sec 1 to 4, plus a progress hub. Served as a static site by GitHub Pages at https://wenjunthenwj.github.io/emath-apps/ from the default branch. There is no build step, package manager, linter or test suite: every app is one self-contained `<folder>/index.html` with inline CSS and JS (CDN fonts and MathLive are the only external loads).

To try a page locally, serve the repo root (apps load `../progress.js`, so opening a file directly loses the tracker):

```
python3 -m http.server 8000   # then open http://localhost:8000/<folder>/
```

For a headless check, use the pre-installed Playwright (`require('playwright')`, `chromium.launch()`), and look at the console for errors.

## How the pieces fit

- `index.html` is the hub. Its `TOPICS` array (search `var TOPICS`) drives the topic map: `{ id: 'emath-apps/<folder>', ch: '<chapter>', sec: <1-4>, title, app, blurb }`. Topics are grouped by `sec` and ordered by `ch`. A topic whose app is not built yet carries `missing: true` and shows a "Coming soon" card; replace that entry when the app is built.
- `progress.js` is loaded by every app as the **first line inside `<head>`**: `<script src="../progress.js"></script>`. It derives the app id from the URL path (`emath-apps/<folder>`), records visits, time, Check and New question presses in `localStorage` key `emathhub.v1`, adds the hub button, light mode, name/class auto-fill and real square-root signs, and exposes `window.HubProgress`.
- Each app's Test yourself finish code must call `window.HubProgress && HubProgress.test(score, maxMarks, 'optional test name');` after saving the score (each question is worth 10 marks). This awards 1 to 3 stars and, for signed-in students whose class level matches the topic's `sec`, sends a new best to the teacher's Star Tracker Google Sheet (column `<chapter>A`; Sec 4 uses `E<chapter>`, E1 to E6, because the S4 tab is shared with A Math).
- Pages opened with `?mb=1` (Math Battles) never record progress.
- `lookback.js` is loaded by `progress.js` in every app. When a step finishes and the app replaces it with a short answer line, it keeps a read-only copy of that step (question, options, pictures) behind a "Show this step again" button; picture options start open. It finds steps by class: `.step.now`, `.step.done`, `.step.locked`, with `.step-h h3` for the title and `.step-b` for the body (A Math apps: `.scard` and `.srow.ok`). Use these classes in new apps. An app with another kind of step calls `HubLookBack.save(card)` before replacing the card and puts the returned HTML in the working. Per-app settings are in `CFG` at the top. The same file sits in `emath-apps/` and `amath-apps/`; change one, copy it to the other.
- `answer-picture.js` is loaded by `progress.js` in every app and exposes `window.HubPic`: `graph`, `quad`, `numline`, `dots` and `show(fn)` (options are listed at the top of the file). On a visual topic, a finished question must show a picture of its answer: call `HubPic.show(() => HubPic.graph({...}))` where the finish card is drawn, in Practice and in Test yourself. In a question with parts, a picture must not give a later part away, so put it on the last part that needs it. The same file sits in `emath-apps/` and `amath-apps/`; change one, copy it to the other.
- `confetti.js` is loaded by `progress.js` in every app: a silent half-second burst when the student's own answer finishes a question, never after Show solution. It finds the finish box by class (`.finish`, `.finbox`, `.donecard`, `.donebox`, `.tdone`, `.tfin`; list at the top of the file), so use one of these in new apps, in Practice and in Test yourself. An app without such a box calls `window.HubConfetti && HubConfetti.solved();` where an answer finishes the question. The same file sits in `emath-apps/` and `amath-apps/`; change one, copy it to the other.
- Square roots: `progress.js` (section "Square roots", same text in both repos: change one, copy it to the other) draws every root in the page as one joined shape. In an app, write a root as `√5`, `√x`, `√(...)`, or `√` followed by an element with a top border; do not style the sign yourself. MathLive and SVG roots are left alone.
- `owner.js` is injected by `progress.js` only for the owner's hub sign-in. It drives an app through the app's own buttons, so it finds them by selector and button text: tabs `#tabs button`; levels `[data-l]`, `[data-level]`, `[data-lvl]`, `#lv button`; question text `#qText`, `.qtext`, `.stem`, `.prompt`; buttons labelled "Show solution", "Next step", "New question" and similar (see the regexes at the top of `owner.js`). Reuse these ids and labels in new apps, or add a per-app entry to `CFG` in `owner.js`.
- `battles/` is the Math Battles game (Firebase, served from this repo by GitHub Pages; see `battles/SETUP.md`). It shares one Firebase project, and so one `database.rules.json`, with A Math Battles in amath-apps (`rooms` here, `amrooms` there): keep both copies identical, and the owner must publish any change in the Firebase console. Battles open the live apps (`../<folder>/?mb=1&seed=..&tab=..&mode=..`), so an app update reaches the game by itself. `battles/topics.js` lists the topics, tabs and levels by Sec level (used by the picker and by the "All Sec N" mixed battles). `battle-bridge.js` in the repo root (same file in `amath-apps/`: change one, copy it to the other) is loaded by `progress.js` only with `?mb=1`: it seeds the question, opens the tab by the words on it, hides menus, hint and reveal buttons, locks after wrong answers and reports progress. It relies on `.step` cards, a visible `.finish` box at the end, `.fb.no` / `.bad` / `.wrong` on wrong answers, and button labels such as "New question", "Show solution" and "Check"; an app that differs needs a `CFG` entry there. If you rename a tab, update its words in `battles/topics.js`.
- One app can serve two topics: `inequalities/` is both Sec 2 Ch 2 and Sec 3 Ch 2. Its two `TOPICS` entries share `id` and add `key` (unique card id), `href` (`inequalities/?sec=2` or `?sec=3`) and `test` (a regex on the test name, so each card shows only its own Test yourself results). In the app, `?sec=` or the signed-in student's class picks the first tab and the default test; the test name ("Sec 3: ...") makes `progress.js` send the stars to the Sec 3 tab.
- `save.js` is loaded by `progress.js` before an app's own scripts, and by both hubs and the dashboard. It keeps each signed-in student's progress (the hub record and every key an app writes to `localStorage`) in Firebase, brings it back on any device, and swaps it when another student signs in. New apps are covered by themselves. **Never erase student progress.** Only when the owner asks for a reset, change `YEAR` at the top of the file, in both repos: everyone starts empty, and the old data is set aside, not deleted. The same file sits in `emath-apps/` and `amath-apps/`; change one, copy it to the other.
- `live.js` is loaded by `progress.js` in every app and by both hubs. It sends signed-in students' practice to Firebase and shows assigned units on the hubs; `teacher/` is the teacher dashboard for both E Math and A Math (see `teacher/SETUP.md`). It hears `hub:check`, `hub:solved` (from `confetti.js`) and `hub:test` events, so an app needs no code of its own. It also counts work per topic tab and level (`u` in the record) by reading the pressed button in `#tabs` and the pressed Easy / Medium / Hard button, and counts nothing to a tab while the tabs are hidden in Test yourself: keep `id="tabs"` and `aria-selected`/`aria-pressed` in new apps. Renaming a tab starts a new count for it. The dashboard reads `var TOPICS` out of both hubs' `index.html`, so keep that list's layout. The teacher password lives only in Firebase (`tracker/teacherKey`): never write it in this public repo. The same file sits in `emath-apps/` and `amath-apps/`; change one, copy it to the other.
- `circle-properties/` comes from the A Math repo (amath-apps), which shares the sign-in (`mathhub.profile`) and the same tracker design.

## Adding or updating an app

1. New app: create `<folder>/index.html` (lowercase, hyphenated topic name), with the `progress.js` tag and the `HubProgress.test` call.
2. Add or update its `TOPICS` entry in `index.html` under the right Sec level and chapter, replacing any `missing: true` placeholder.
3. Add a row to the folder table in `README.md`.
4. Add the topic to `battles/topics.js`, open each section with `?mb=1` and play one question to the end (see `battles/SETUP.md`).

## Rules for every app

These are the owner's standing requirements; check each one before calling an app done.

- **Math typesetting everywhere**: questions, hints, working, solutions and answer boxes. Square roots use a real radical with a vinculum over the whole radicand, never `√(...)`. Fractions are stacked, powers raised, never plain `x^2` or `3/4`.
- **Answer boxes are math editors** (MathLive `<math-field>`, as in `vectors/`, `matrices/`, `probability/`, `data-analysis/`, `graphs-of-functions/`, `prwc/`) that render as the student types, plus an on-screen keypad for the symbols the answers need (π, θ, √, powers, fractions, degrees). Test every input box, especially powers and fractions.
- **Layout**: the Easy / Medium / Hard buttons sit in the tabs bar, not the header. The Practice tab comes before the Explore tab.
- **Pedagogy**: build on CPA (concrete, pictorial, abstract) with interactive visuals, in the spirit of Amplify Classroom activities. Steps are scaffolded and checked one at a time with hints and a Show solution. Students select (click points, pick reasons) as well as type.
- **Nothing a step needs may disappear** (a fatal bug): while a student is on a step, every diagram, graph, table, answer option and earlier value it mentions must be on screen or reopen with one click, in Practice and in Test yourself. `lookback.js` covers finished step cards; pictures and tables outside the step cards are up to the app. Check every step of every question type before publishing.
- **Multi-part questions**: once a part (i), (ii), (iii)... is finished, the student can click back to it and see its working, answer and graph again.
- **Test yourself** mode is required (one test per chapter if an app spans chapters).
- Clean light theme, large fonts for projector use, Singapore spelling and notation. Intermediate working to 5 s.f., final answers to 3 s.f. (angles to 1 d.p.) unless the question says otherwise.
- No feedback/highlighter button in shipped apps.

## Exam questions

Questions are adapted from the textbook, O-Level papers and school prelims, with the source shown. The PDFs live in the project folder `/mnt/project-files/E Math Claude/` (O Level Papers, School Papers). Search the text copies in `/mnt/project-files/exam-paper-text/` first (one `.txt` per PDF, same name; see its README). OCR garbles symbols, so copy exact wording from the rendered PDF page. When a new scanned PDF is added, OCR it and add its `.txt` there.

## Helper agents

Three subagents live in `.claude/agents/`. Each starts fresh and returns a short report, so bulky reading stays out of the main session. The owner wants them used: whenever you build or update an app, always use all three, in this order, without waiting to be asked.

- **paper-finder** (read-only, cheap model): finds O-Level and prelim questions on a topic in `/mnt/project-files/exam-paper-text/`, with source and page, checked against the PDF. Use before writing questions for an app.
- **student-qa-tester**: plays a student, answers some right and some wrong, and checks the maths and every rule above. Use when an app is built or changed, before calling it done; fix its Critical and Major issues and test again.
- **hub-publisher**: puts the app in its folder, adds or updates its hub card (right Sec and chapter, replacing any placeholder), updates `README.md`, checks the hub, then commits and pushes. Use last, once QA passes.

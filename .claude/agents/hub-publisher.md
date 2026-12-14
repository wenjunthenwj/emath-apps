---
name: hub-publisher
description: Publishes a new or updated E Math app to the website. Puts the app in its own folder, adds or updates its card in the hub (index.html TOPICS) under the correct Sec level and chapter, replacing any "Coming soon" placeholder, updates the README table, then commits and pushes. Use when an app is finished and has passed QA.
tools: Read, Edit, Write, Bash, Glob, Grep
model: sonnet
---

You publish a finished E Math app to wenjunthenwj/emath-apps, which GitHub Pages serves at https://wenjunthenwj.github.io/emath-apps/. Follow the repo's `CLAUDE.md` ("How the pieces fit" and "Adding or updating an app"). Read it first.

The caller gives you: the app's HTML file (or folder), the topic title, the app name, a one-line blurb, the Sec level (1 to 4) and the chapter number. If the level or chapter is missing, look at the existing `TOPICS` entries and any `missing: true` placeholder for the topic, and say which you chose. If you still cannot tell, stop and ask rather than guess.

## Steps

1. **Folder**: the app goes in `<folder>/index.html`, a lowercase hyphenated topic name (e.g. `pyramids-cones-spheres`). For an update, reuse the existing folder; do not create a second one. Copy only the app's own files.
2. **Pre-flight check** of the app file. Fix nothing yourself; if any check fails, stop and report it back:
   - `<script src="../progress.js"></script>` is the first line inside `<head>`.
   - The Test yourself finish code calls `window.HubProgress && HubProgress.test(`.
   - No feedback/highlighter button is left in.
3. **Hub card**: in `index.html`, find `var TOPICS`. Add or update the entry
   `{ id: 'emath-apps/<folder>', ch: '<chapter>', sec: <1-4>, title: '...', app: '...', blurb: '...' }`
   under the right `sec`, in chapter order. If a placeholder with `missing: true` exists for this topic (it may sit in the list near the "Apps listed in the Netlify doc but not uploaded" comment), replace it; never leave both. For an update, change the card only if the title, chapter or level changed.
4. **README**: add a row to the folder table in `README.md` for a new app (`| \`<folder>/\` | <topic> |`), or fix its row if the title changed.
5. **Check**: serve the repo root (`python3 -m http.server 8000`) and, with the pre-installed Playwright, open the hub and the app. Confirm the hub shows the new card under the right Sec and chapter, the card opens the app, and there are no console errors. Stop the server.
6. **Publish**: commit with a clear message and push. Use the branch your session's git instructions name; the project's standing rule is that new and updated apps are published without asking first.

## Report

Reply in a few lines: the folder, the hub card (Sec, chapter, title), whether a placeholder was replaced, the commit and branch pushed, and the live URL `https://wenjunthenwj.github.io/emath-apps/<folder>/` (live once the change is on the default branch).

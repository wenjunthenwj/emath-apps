# Teacher dashboard: setup and how it works

One dashboard, https://wenjunthenwj.github.io/emath-apps/teacher/, covers the E Math and A Math apps. It uses the Math Battles Firebase project.

## Switch it on (once)
1. Copy all of `battles/database.rules.json`, paste it over the rules in Firebase (Realtime Database → Rules) and click **Publish**.
2. In Realtime Database → Data, add `tracker` → `teacherKey` with the teacher password as its value: small letters, no spaces, starting with a letter, at least 8 characters.

**Never write the password in this repo**: it is public. To change it, edit `teacherKey` in Firebase. That signs every teacher out at once.

## Use it
- On either hub, click **Teacher sign-in** at the top and type the password (capitals and spaces don't matter). Typing it in the **Class** box of the student sign-in works too. Closing the tab signs you out.
- Type a class, such as 1C7, or up to 4 classes for a combined lesson, such as 1C5, 1C6. Buttons switch between all of them and one class. Students appear once they have signed in on a hub with that class.
- In All topics, click a topic to see its own tabs (Notation, Like terms, ...): for each student, the questions solved in each tab by level, and the time spent. "See tabs" on an assigned unit opens the same view.
- Tabs are found by themselves: `live.js` reads the buttons in the app's `#tabs`, so a new app needs no extra code. It has recorded them since 30 Dec 2026.
- **Assigned units**: pick a unit, a goal and a due date. Students see it at the top of both hubs within a minute.

## How it works
- `live.js` (same file in both repos) keeps each signed-in student's record and sends changes: a solved question or a finished test after about a second, other activity within about 45 seconds. "Questions solved" comes from `confetti.js`, so a question counts only when the student's own answer finishes it (Show solution on an earlier step doesn't matter). An app that serves two topics sets `window.HUB_PART` so each topic gets its own count (see `inequalities/`).
- The dashboard reads the topic lists from `var TOPICS` in the two hubs, so new apps appear by themselves. Keep that list's layout.
- The same name on two devices is added together. Misspelt names show as separate students; open one to remove it.

```
tracker/
  teacherKey                     the password (no page can read it)
  teachers/<uid>                 what a signed-in teacher typed; must equal teacherKey
  saves/27<CLASS>/<code>/        a student's whole progress (save.js): k/<key> = { t, v }, d/<uid> = practice per device
  classes/271C7/                 27 is the school year (YEAR in save.js), then the class
    assign/<id>                  id (app), title, sub, href, q (questions), s (stars), due, note, at
    students/<uid>_<code>        n (name), at (last seen), on (app open now), a/<app> (progress, as JSON text)
```

## Reset for a new school year
Nothing erases progress by itself. To reset everyone, change `YEAR` in `save.js` in **both** repos and publish. Every device signs out and starts empty, and the dashboard shows new, empty classes with no assigned units. The old data stays in Firebase under the old year, and on each device in localStorage `mathhub.before`. The Star Tracker sheet is separate.

## Limits
- A class name of 8 or more letters is taken for a password attempt and refused: classes should look like 1C7.
- Students sign in with just a name and class, so one could type a classmate's name or a made-up one. Signing in with a classmate's name and class shows that classmate's progress. Students can't list a class or change another device's record on the dashboard.
- Anyone who learns the password can see names and progress.

## Test locally
Serve the folder that holds both repos, run the Firebase database emulator with these rules, and set `localStorage['mathhub.liveTest'] = 'http://127.0.0.1:9000'` (works on localhost only). Anonymous sign-in needs a stand-in that returns an unsigned token.

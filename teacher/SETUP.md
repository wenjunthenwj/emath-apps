# Teacher dashboard: setup and how it works

One dashboard, https://wenjunthenwj.github.io/emath-apps/teacher/, covers the E Math and A Math apps. It uses the Math Battles Firebase project.

## Switch it on (once)
1. Copy all of `battles/database.rules.json`, paste it over the rules in Firebase (Realtime Database → Rules) and click **Publish**.
2. In Realtime Database → Data, add `tracker` → `teacherKey` with the teacher password as its value: small letters, no spaces, starting with a letter, at least 8 characters.

**Never write the password in this repo**: it is public. To change it, edit `teacherKey` in Firebase. That signs every teacher out at once.

## Use it
- On either hub, click **Teacher sign-in** at the top and type the password (capitals and spaces don't matter). Typing it in the **Class** box of the student sign-in works too. Closing the tab signs you out.
- Type a class, such as 1C7. Students appear once they have signed in on a hub with that class.
- **Assigned units**: pick a unit, a goal and a due date. Students see it at the top of both hubs within a minute.

## How it works
- `live.js` (same file in both repos) keeps each signed-in student's record and sends changes: a solved question or a finished test after about a second, other activity within about 45 seconds. "Questions solved" comes from `confetti.js`, so a question counts only when the student's own answer finishes it (Show solution on an earlier step doesn't matter). An app that serves two topics sets `window.HUB_PART` so each topic gets its own count (see `inequalities/`).
- The dashboard reads the topic lists from `var TOPICS` in the two hubs, so new apps appear by themselves. Keep that list's layout.
- The same name on two devices is added together. Misspelt names show as separate students; open one to remove it.

```
tracker/
  teacherKey                     the password (no page can read it)
  teachers/<uid>                 what a signed-in teacher typed; must equal teacherKey
  classes/1C7/
    assign/<id>                  id (app), title, sub, href, q (questions), s (stars), due, note, at
    students/<uid>_<code>        n (name), at (last seen), on (app open now), a/<app> (progress, as JSON text)
```

## Limits
- On a shared device, the first student who signs in after this went live brings along the progress already saved there. After that each student is kept apart.
- A class name of 8 or more letters is taken for a password attempt and refused: classes should look like 1C7.
- Students sign in with just a name and class, so one could type a classmate's name or a made-up one. They can't read anyone's progress or change another device's record.
- Anyone who learns the password can see names and progress.

## Test locally
Serve the folder that holds both repos, run the Firebase database emulator with these rules, and set `localStorage['mathhub.liveTest'] = 'http://127.0.0.1:9000'` (works on localhost only). Anonymous sign-in needs a stand-in that returns an unsigned token.

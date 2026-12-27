# Math Battles: setup and how it works

Files in this folder:
- `index.html` is the whole game: lobby, town, battles and teacher screen.
- `database.rules.json` contains the security rules you paste into Firebase (for this game and A Math Battles).
- `apps/` holds battle copies of your 10 apps plus `battle-bridge.js`. Battles open these inside the game.

## Firebase: switch it on (once)
Both games (E Math and A Math) share one free Firebase project, `math-battles-50a05`. Its settings are already inside both `index.html` files.

1. Open https://console.firebase.google.com/project/math-battles-50a05/authentication/providers and make sure **Anonymous** says *Enabled*. (Students never make accounts.)
2. Open the rules file on GitHub, https://github.com/wenjunthenwj/emath-apps/blob/main/battles/database.rules.json, and click the **Copy raw file** button.
3. Open https://console.firebase.google.com/project/math-battles-50a05/database/math-battles-50a05-default-rtdb/rules, delete everything, paste, and click **Publish**.

One rules file covers both games: E Math rooms are stored under `rooms`, A Math rooms under `amrooms`. A Firebase database holds only one set of rules, so always paste this combined file. The copies in `emath-apps/battles/` and `amath-apps/amath/battles/` are identical: change one, copy it to the other, then publish it again.

### Starting again with a new Firebase project
1. https://console.firebase.google.com → **Create a project** (Analytics can be off).
2. **Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
3. **Databases & Storage → Realtime Database → Create database**, Singapore (`asia-southeast1`), **locked mode**. Then paste the rules as above.
4. **Project settings (gear) → General → Your apps → Web (`</>`)**. Register an app without hosting and copy the `firebaseConfig` block, including `databaseURL`.
5. Replace `const firebaseConfig = {...}` in the `index.html` of **both** games.

## Putting changes online
The game is served by GitHub Pages from the default branch, like the other apps. Merging a change puts it online after a minute or two. Netlify is no longer used.

## Running a lesson
1. On the projector, open https://wenjunthenwj.github.io/emath-apps/battles/ and click **Create a room**.
2. Students open the same link, type the code and a nickname, and make their character.
3. As soon as students join they appear in the town and can **walk around and explore** while everyone else joins. Battles stay locked until you start.
4. Click **▶ Start game** when you're ready. It works with just 1 student.
5. The teacher screen shows the whole town live (in the lobby too), a leaderboard, and the battles happening now.
6. Click **End room** twice at the end. This deletes everything for that room.

## How students play
- **Walk** with the arrow keys (or W A S D).
- **Challenge:** walk up to someone and press **E** (or click them), pick a topic, the kind of question and the level, and wait for them to accept or say no.
- Anyone already in a battle has an orange **⚔️ In a battle** tag and can't be challenged.
- **Group battles (3 or 4 players)** happen in the **Battle Arena**, which has four courts (Court 1 to Court 4). When 3 or 4 players stand on the same court, any of them can click **Start a battle**. All four courts can run at the same time. Two-player duels can happen anywhere.
- **The town** is 96 × 72 tiles. Fountain Plaza is in the middle, with Town Hall, Maple Homes, Old Library, Apple Orchard, Lily Pond Park, Market Street, Windmill Meadow and the Battle Arena around it. Further out are Hilltop Observatory, Campfire Clearing, Sandy Dunes, the Hedge Maze (with a trophy hidden inside), Math Academy, the Playground, Seaside Café, Flower Garden, Lighthouse Point, Seaside Pier and Sunny Beach. A banner shows the name of each place as you walk in, and the minimap at the top shows where everyone is.
- **Picking a battle:** the challenger picks a topic, then the kind of question (the sections of your app, e.g. *Exam questions*, *HCF*, *LCM*) and the level (Easy, Medium, Hard). Most topics also have a **⚡ Quick-fire** option with short typed answers.
- **In an app battle**, your real app opens inside the battle, with its blocks, diagrams, keypads and step-by-step checking. Everyone gets the **same question** (same random numbers). The menus, *New question* and *Show solution* buttons are hidden. Hints still work.
  Each player's progress (e.g. "2/4 steps") shows live at the top. The first player to finish **every step** of the question wins it and **1 point**. If nobody finishes in time, the battle moves on.
- **No guessing:** after a wrong answer the app locks for **5 seconds**, then 10, 15 and 20 seconds for further wrong answers on the same question. The countdown shows on top of the app, and the other players see a ✗ for each wrong try. Change the waits in `WRONG_LOCK_SECONDS` near the top of the script.
- Battles don't touch students' saved progress in the normal apps.
- **Quick-fire battles** work as before: first correct typed answer wins, wrong answers lock you out with the same growing wait, and a hint appears halfway.

## Battle length
| Level | Questions | Time per question | Longest battle |
|---|---|---|---|
| Easy | 3 | 2 min | about 6½ min |
| Medium | 3 | 2½ min | about 8 min |
| Hard | 2 | 4 min | about 8½ min |
| Quick-fire | 3–5 | 40–90 s | 5 min |

Statistics has no levels in the app, so it uses the Medium setting. Change these numbers in `APP_LEVELS` near the top of the script.

## Adding a topic later
1. Put a copy of the new app in the `apps` folder.
2. In that copy, add this line right after `<meta charset="utf-8">`:
   ```html
   <script src="battle-bridge.js"></script>
   ```
   (It does nothing when the app is opened normally. It only switches on inside a battle.)
3. In `index.html`, search for **HOW TO ADD A NEW TOPIC** and add one block to the `TOPICS` list with the app's file name and its sections (the `data-tab` names of its tabs).

The bridge expects what all your apps already have: tabs with `data-tab`, level buttons with `data-mode`, and steps in `#steps .step` that get the class `done`. Or send Claude the new app and ask for it to be added.

Other settings (invite time, wrong-answer lockout, whether students see the leaderboard) are under **GAME SETTINGS** near the top of the script.

---

## How the data is stored
```
rooms/
  K7M2QP/                    ← room code
    meta/      hostUid, createdAt, status ("lobby" / "playing"), locked
    players/<id>/  name, avatar (4 digits: skin, hair, hair colour, outfit), joinedAt, online, score, battle
    pos/<id>/      x, y, d (facing), m (walking?)   ← kept separate so moving around doesn't resend everyone's names
    battles/<id>/  host, topic, seed, status, n (questions), secs, inv (invited), acc (accepted), dec (declined),
                   sec (app section or "quick"), lvl (easy/medium/hard), startAt, st (current question + when it started),
                   q/<i>/w (who won question i), prog/<i>/<id> (steps done), tries, gone (gave up)
```
Both players in a battle share the same random `seed`, so they get identical questions without the questions being stored anywhere.

## What the security rules protect, in plain words
- Only signed-in players can read anything, and only if they know the room code.
- Only the teacher who created a room can change its settings, remove players, or delete it.
- Students can only change their own name, character, score and position.
- Only the players in a battle can write to it. Each question's winner can be set **once**, and only to yourself, so nobody can steal a point after someone else answered first.
- Values must be the right type and size, so nobody can stuff junk into the database.

(A determined student could still give themselves points using the browser's developer tools. That's normal for a free, server-less classroom game.)

## Firebase usage
The free Spark plan allows 100 people online at once and 10 GB of downloads a month.
Walking around is the biggest user. A class of 40 uses very roughly 0.5–1 GB in an hour of play, so the free plan covers several lessons a month.
You can check usage in **Realtime Database → Usage**.

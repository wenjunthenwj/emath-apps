# E Math Apps

Interactive revision apps for Singapore Mathematics (E Math, Sec 1 to 4), with a hub that tracks progress across every topic.

**Live site:** https://wenjunthenwj.github.io/emath-apps/

Same setup as the A Math hub ([math-apps](https://github.com/wenjunthenwj/math-apps)).

## What's here

| Folder | Topic |
|---|---|
| `index.html` | The hub: sign-in, topic map, progress, suggested next topic, backup/restore |
| `progress.js` | Small tracker every app loads: visits, time, checks and Test yourself scores, light mode, E Math hub button, name/class auto-fill, real square-root signs |
| `lookback.js` | Loaded by `progress.js`: a finished step keeps its question, options and pictures behind a "Show this step again" button. Same file in amath-apps |
| `confetti.js` | Loaded by `progress.js`: a silent half-second confetti burst when a student solves a question. Same file in amath-apps; change one, copy it to the other |
| `save.js` | Loaded by `progress.js` and the hub: keeps each student's progress in Firebase and brings it back on any device. Holds the reset (`YEAR`). Same file in both repos; change one, copy it to the other |
| `live.js` | Loaded by `progress.js` and the hub: sends signed-in students' practice to the teacher dashboard and shows assigned units. Same file in amath-apps; change one, copy it to the other |
| `teacher/` | Teacher dashboard for E Math and A Math: live class progress and assigned units (Firebase; see its SETUP.md) |
| `battle-bridge.js` | Loaded by `progress.js` only inside a Math Battles battle (`?mb=1`): same question for everyone, no menus, reports progress. Same file in emath-apps and amath-apps |
| `owner.js` | Owner toolbar, loaded only in owner mode |
| `prime-factors/` | Sec 1 Ch 1 | Primes, HCF and LCM (Prime Blocks) |
| `negative-numbers/` | Sec 1 Ch 2 | Negative Numbers (Negative Number Lab) |
| `approximation/` | Sec 1 Ch 3 | Approximation and Estimation (Approximation Lab) |
| `algebra/` | Sec 1 Ch 4 | Basic Algebra and Algebraic Manipulation (Algebra Moves) |
| `linear-equations/` | Sec 1 Ch 5 | Linear Equations (Balance Lab) |
| `linear-graphs/` | Sec 1 Ch 6 | Linear Functions and Graphs (Coordinate Quest) |
| `number-patterns/` | Sec 1 Ch 7 | Number Patterns (Number Patterns) |
| `percentage/` | Sec 1 Ch 8 | Percentage (Percentage Lab) |
| `ratio-rate/` | Sec 1 Ch 9 | Ratio, Rate and Speed, Finance (Ratio, Rate & Finance) |
| `angles-polygons/` | Sec 1 Ch 10–11 | Angles, Triangles, Quadrilaterals and Polygons (Angle Analysis) |
| `area-volume/` | Sec 1 Ch 12–13 | Perimeter, Area, Volume and Surface Area (Area & Volume Studio) |
| `data-handling/` | Sec 1 Ch 14 | Statistical Data Handling (Graph Detective) |
| `simultaneous-equations/` | Sec 2 Ch 1 | Simultaneous Linear Equations (Simultaneous Equations Lab) |
| `inequalities/` | Sec 2 Ch 2 and Sec 3 Ch 2 | Linear Inequalities and Simultaneous Linear Inequalities (Inequality Lab; the hub's two cards open `?sec=2` and `?sec=3`) |
| `expansion-factorisation/` | Sec 2 Ch 3–4 | Expansion and Factorisation, Algebraic Identities (Expansion & Factorisation Master) |
| `quadratic-equations-graphs/` | Sec 2 Ch 5 | Quadratic Equations and Graphs (Quadratic Equations & Graphs Lab) |
| `algebraic-fractions/` | Sec 2 Ch 6 | Algebraic Fractions and Formulae (Fraction & Formula Lab) |
| `proportion/` | Sec 2 Ch 7 | Direct and Inverse Proportion (Proportion Finder) |
| `congruence-similarity/` | Sec 2 Ch 8 | Congruence and Similarity (Match & Scale Lab) |
| `pythagoras-theorem/` | Sec 2 Ch 9 | Pythagoras’ Theorem (Hypotenuse Hunter) |
| `trigonometric-ratios/` | Sec 2 Ch 10 | Trigonometric ratios (Trig Ratio Lab) |
| `pyramids-cones-spheres/` | Sec 2 Ch 11 | Volume and Surface Area of Pyramids, Cones and Spheres (3D Solids Studio) |
| `statistical-diagrams/` | Sec 2 Ch 13–14 | Statistical Diagrams, Averages (Stat Diagram Quest) |
| `quadratic-equations/` | Sec 3 Ch 1 | Quadratic Equations and Functions (Quadratic Lab) |
| `indices/` | Sec 3 Ch 3 | Indices and Standard Form (Power Up) |
| `coordinate-geometry/` | Sec 3 Ch 4 | Coordinate Geometry (Point to Point) |
| `graphs-of-functions/` | Sec 3 Ch 5 | Graphs of Functions and Graphical Solution (Graphing Simulator) |
| `trigonometry/` | Sec 3 Ch 6–7 | Trigonometry, Bearings and 3D Problems (Triangle Trig Explorer) |
| `arc-sector-radian/` | Sec 3 Ch 8 | Arc Length, Area of Sector and Radian Measure (Slice of Pi) |
| `similarity-congruence/` | Sec 3 Ch 9–10 | Congruence and Similarity Tests, Area and Volume of Similar Figures and Solids (Similarity and Congruency Proofs Lab) |
| `circle-properties/` | Sec 3 Ch 11 | Geometrical Properties of Circles (Circle Theorems and Proofs) |
| `sets/` | Sec 4 Ch 1 | Set Language and Notation (Venn Lab) |
| `probability/` | Sec 4 Ch 2 | Probability of Combined Events (Probability Paths) |
| `data-analysis/` | Sec 4 Ch 3 | Statistical Data Analysis (Data Analysis Buddy) |
| `matrices/` | Sec 4 Ch 4 | Matrices (Into the Matrix) |
| `vectors/` | Sec 4 Ch 5 | Vectors in Two Dimensions (Vector Pathfinder) |
| `prwc/` | Sec 4 Ch 6 | Problems in Real-World Contexts (PRWC Lab) |
| `calculator/` | For teachers: Calculator Demo Studio (fx-97SG X emulator) |
| `diagram-maker/` | For teachers: Exam Diagram Maker |
| `battles/` | Math Battles class game (Firebase; see its SETUP.md) |

`circle-properties/` is the Circle Theorems and Proofs app from the A Math repo (it has an E Math theorem set).

## Updating an app

Replace the app's `index.html` with the new version. Keep two things so the hub keeps tracking it:

1. `<script src="../progress.js"></script>` right after `<head>`.
2. In the Test yourself finish code, after the score is saved: `window.HubProgress && HubProgress.test(score, maxMarks, 'optional test name');`

## Adding a new app

Make a folder `<app-name>/index.html`, add the same script tag and the Test yourself line, then add it to the `TOPICS` list in `index.html`.
For an app that is not uploaded yet, add `missing: true` to its `TOPICS` entry to show a "Coming soon" card.

## Progress

Progress is stored per device in `localStorage` (key `emathhub.v1`, separate from the A Math hub). Nothing is uploaded. Use **Back up progress** and **Restore from backup** on the hub to move between devices.
The sign-in (`mathhub.profile`) is shared with the A Math hub, so signing in on one signs you in on both.

## Owner mode

Sign in on the hub with name **WONJON** (or Won Jon) and class **axolotl** to get an Owner toolbar in every app (`owner.js`):
reveal the next step, solve the whole question (so every part and step can be revisited in any order),
swap a Test yourself question for a new example, and a Question types overview of every tab and level.
This is a convenience switch, not security: the check runs in the browser.

## Stars and the Star Tracker

After every Test yourself the student gets 1 to 3 stars: 3 stars above 90%, 2 above 50%, 1 above 20%.
If they are signed in on the hub, their best stars are also sent to the teacher's Star Tracker Google Sheet
(the same Apps Script web app as the A Math hub, `stars-sync.gs` in the amath-apps repo).
The column is `<chapter>A`, e.g. `11A` (Sec 4 uses `E1` to `E6`, because the S4 tab is shared with A Math), on the `S<level> ... data` tab, where the level is the first digit of the class
(1C2 goes to Sec 1, 4E1 to Sec 4). Stars are only sent when the topic's Sec level matches the student's class,
and only when they beat the student's previous best. If the name or the column is not in the sheet, nothing is written.

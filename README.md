# Chezztro

A complete chess game in the browser with a playful retro look — cream, pink,
cyan and yellow, chunky borders and hard shadows. Play against the computer
or against a friend on the same screen.

![Chezztro landing page](screenshots/landing-desktop.png)

![Chezztro board](screenshots/board-desktop.png)

![Story Mode map](screenshots/story-map.png)

![Story Mode dialog](screenshots/story-dialog.png)

## Features

- **Full chess rules, hand-written engine** — legal moves for every piece,
  captures, check, checkmate, stalemate, castling (including not castling
  through or into check), en passant (including the pinned-pawn edge case),
  promotion with a piece picker, fifty-move rule, threefold repetition and
  insufficient-material draws. No chess library is used; the engine lives in
  `src/chess/engine.js` and is covered by 35 Node tests.
- **Play vs CHEZZY by Elo** — pick 400, 800, 1200, 1600 or 2000 Elo.
  Search runs in a Web Worker (negamax, alpha-beta, quiescence, move
  ordering with MVV-LVA/killer/history, iterative deepening with a hard
  time cap), so the UI and clock never freeze and replies feel instant.
  Lower Elo levels play shallower and sometimes pick a measured
  suboptimal move from the scored candidate list — never a random move.
  Higher Elo always plays the best move it finds. Play as White or Black.
  The Elo numbers are honest estimates for this engine, not official
  ratings. Mapping: 400 = depth 1, 100 ms, 50% chance to pick from the
  top 8 moves within 420 cp; 800 = depth 2, 220 ms, 30%, top 6 within
  300 cp; 1200 = depth 3, 480 ms, 15%, top 4 within 180 cp; 1600 =
  depth 4, 850 ms, 5%, top 3 within 90 cp; 2000 = depth 5, 1200 ms, no
  blunders. Story opponents interpolate between these anchors up to the
  2600 Elo final boss (depth 6, 1300 ms).
- **Story Mode: Road to Grandmaster** — 16 opponents unlocked one by one,
  from a coffee-stall friend (300 Elo) through the city club and the world
  stage to parody Grandmasters and finally CHEZZY himself (2600 Elo).
  Five chapters with their own retro backdrops, visual-novel dialogues
  before and after every match (typewriter text, skip button, Indonesian
  and English), original caricature avatars, 1-3 stars per opponent
  (win / queen survives / checkmate), and a player title that climbs from
  Beginner to Grandmaster. The story clock is locked by chapter and
  cannot be changed mid-match: chapters 1-2 play 10+2, chapters 3-4
  play 15+10, and the final plays 20+10; the time control is shown on
  the story map and dialogue screen before each match. Progress saves
  to Firestore when signed in and to `localStorage` as a guest. The Grandmaster names are playful
  parodies with deliberately different looks, not the real people.
- **Character + username + flag** — pick one of 10 original retro avatar
  templates (5 male, 5 female, varied skin tones, hair and accessories),
  your own username (3-16 letters, numbers or underscore) and a country
  flag from a grid of 32 countries. Guests can pick a character too
  (saved in `localStorage`); signed-in players save it to Firestore
  `profiles/{uid}.avatar`. Your character shows on the player panel,
  account chip, story map marker and your side of the visual-novel
  dialogue, instead of your Google photo, and can be changed any time.
  Usernames are format-validated but not checked for global uniqueness.
- **Fullscreen** — a ⛶ button on the landing, story map and game screens
  expands the board to fill the screen; the desktop layout also uses a
  larger board with less empty space.
- **Landing page first** — sign in with Google for the online daily streak,
  or hit Play as Guest and jump straight into the full game.
- **Two players, one screen** — pass-and-play on the same device.
- **Drag and drop or click-click** — legal target dots and capture rings,
  last-move highlight, red king when in check, sliding move animation.
- **Chess clock** — no clock, 1, 3, 5 or 10 minutes, optional +2s increment.
  Flagging loses, unless the opponent has no mating material (draw).
- **Evaluation bar** next to the board, captured pieces grouped by type
  with counts (for example ♟×3) plus the material difference, and player
  panels with names and ratings.
- **Move history in algebraic notation** — click any move to review that
  position, step with the navigation buttons, jump back to live.
- **Move classification** — every move is graded in a separate worker
  (Brilliant !!, Great !, Best, Excellent, Good, Book, Inaccuracy ?!,
  Mistake ?, Blunder ??) from the centipawn loss against the engine's
  best move: Best within 10 cp, Excellent within 25, Good within 50,
  Inaccuracy 51-120, Mistake 121-300, Blunder over 300. Book covers
  common opening moves in the first 10 moves. Brilliant needs a real
  sacrifice (material given up, or a piece left en prise worth at least
  200 cp more than what it captured) while the position stays at least
  equal. Great is the only move that saves or clearly wins. Badges show
  on the destination square and in the history, and the game-over card
  summarizes counts plus accuracy per player. Classification never
  delays CHEZZY's reply.
- **CHEZZY thug-life pawn** — gold chain, shades and a troll grin;
  the final-boss version wears a crown on top.
- **Draw offers and resign** with confirmation. The computer accepts a draw
  when it is not better. Every game-ending or game-changing button
  (draw, resign, new game, undo, flip, restart with settings, leaving
  mid-game, sign out) asks first in a retro modal, so a misclick
  cannot ruin a game. Esc or clicking outside cancels.
- **PGN export** — copy a proper PGN with headers to the clipboard.
- **Settings saved locally** — coordinates, move hints, retro blip sounds
  (WebAudio, no audio files), three retro board color themes.
- **Local stats** — wins, draws and losses against the computer per level,
  stored in `localStorage`, per Elo level.
- **Google sign-in + daily streak** — sign in with Google via Firebase
  Auth; finishing a game against CHEZZY updates your online streak
  (🔥 days in a row, Asia/Jakarta dates) and win/draw/loss record in a
  Firestore `profiles/{uid}` document that only you can read and write.
  Guests get the full game without signing in.
- Fully responsive: side panel on desktop, stacked on phones.

## How to play

Pick a mode, level, side and clock in the setup card, then start a new game.
Click a piece (or drag it) to see its legal moves. When a pawn reaches the
last rank, choose the promotion piece. Use Undo to take back a move (two
plies against the computer), Flip to turn the board around, and the history
list to review earlier positions.

## Run locally

```bash
npm install
npm run dev
```

Run the engine tests:

```bash
npm test
```

Build for production:

```bash
npm run build
```

## Google login + streak (Firebase)

Sign-in and the online streak run on the Firebase project **chezztro**
(Google provider enabled in Firebase Authentication, Cloud Firestore in
asia-southeast2). The web config lives in
[`src/firebase.js`](src/firebase.js) — a Firebase web config is public by
design and safe to ship in browser code; it only identifies the project.
Security comes from Firestore Rules, not from hiding the config. The rules
in place let each signed-in user touch only their own profile document:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /profiles/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

No `.env` file is needed. If you fork this and point it at your own
Firebase project, swap the config in `src/firebase.js`, enable the Google
provider under **Authentication → Sign-in method**, create the Firestore
database with the rules above, and add every domain the game runs on
(`localhost` for local dev, plus your deployed domain) under
**Authentication → Settings → Authorized domains**, or the Google popup
will refuse to open there.

When you finish a game against CHEZZY while signed in, your streak updates:
same day keeps the streak, playing again the next day (Asia/Jakarta) adds
one, and skipping a day resets it to 1. Wins, draws and losses are counted
alongside in `profiles/{uid}` (`username`, `flag`, `avatar`, `story` progress,
`displayName`, `photoURL`, `currentStreak`, `longestStreak`,
`lastPlayedDate`, `wins`, `draws`, `losses`, `updatedAt`).

## Tech stack

- React 18 + Vite
- Hand-written chess engine (move generation, SAN, negamax AI in a Web
  Worker) in plain JavaScript — zero chess dependencies
- WebAudio for synthesized retro sound effects
- `localStorage` for settings and local stats
- Firebase (Authentication with Google sign-in + Cloud Firestore) for the
  online daily streak

## Project structure

```
src/
  App.jsx          game UI: board, panels, clock, history, settings, auth,
                   story map and visual-novel dialogues
  i18n.js          Indonesian / English UI text
  story.js         Story Mode opponents, chapters, titles, progress logic
  story-dialogue.js  visual-novel dialogue for all 16 opponents (ID/EN)
  profile.js       country flags, username validation, avatar templates
  avatar.jsx       parametric SVG player-character templates
  styles.css       retro playful theme, chapter scenes, fullscreen layout
  sound.js         WebAudio blips
  firebase.js      Firebase app, Auth and Firestore setup
  chess/
    engine.js      rules, move generation, SAN, evaluation, Elo AI search
    ai-worker.js   Web Worker running the AI search off the main thread
tests/
  engine.test.mjs  37 rule, AI, story and profile tests, plain Node
```

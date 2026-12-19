# Chezztro

A complete chess game in the browser with a playful retro look — cream, pink,
cyan and yellow, chunky borders and hard shadows. Play against the computer
or against a friend on the same screen.

![Chezztro landing page](screenshots/landing-desktop.png)

![Chezztro board](screenshots/board-desktop.png)

## Features

- **Full chess rules, hand-written engine** — legal moves for every piece,
  captures, check, checkmate, stalemate, castling (including not castling
  through or into check), en passant (including the pinned-pawn edge case),
  promotion with a piece picker, fifty-move rule, threefold repetition and
  insufficient-material draws. No chess library is used; the engine lives in
  `src/chess/engine.js` and is covered by 25 Node tests.
- **Play vs computer** — minimax search with alpha-beta pruning, material and
  piece-square evaluation, three levels (Easy / Medium / Hard). Play as
  White or Black.
- **Landing page first** — sign in with Google for the online daily streak,
  or hit Play as Guest and jump straight into the full game.
- **Two players, one screen** — pass-and-play on the same device.
- **Drag and drop or click-click** — legal target dots and capture rings,
  last-move highlight, red king when in check, sliding move animation.
- **Chess clock** — no clock, 1, 3, 5 or 10 minutes, optional +2s increment.
  Flagging loses, unless the opponent has no mating material (draw).
- **Evaluation bar** next to the board, captured pieces with material
  difference, player panels with names and ratings.
- **Move history in algebraic notation** — click any move to review that
  position, step with the navigation buttons, jump back to live.
- **Draw offers and resign** with confirmation. The computer accepts a draw
  when it is not better.
- **PGN export** — copy a proper PGN with headers to the clipboard.
- **Settings saved locally** — coordinates, move hints, retro blip sounds
  (WebAudio, no audio files), three retro board color themes.
- **Local stats** — wins, draws and losses against the computer per level,
  stored in `localStorage`.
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
alongside in `profiles/{uid}` (`displayName`, `photoURL`, `currentStreak`,
`longestStreak`, `lastPlayedDate`, `wins`, `draws`, `losses`, `updatedAt`).

## Tech stack

- React 18 + Vite
- Hand-written chess engine (move generation, SAN, minimax AI) in plain
  JavaScript — zero chess dependencies
- WebAudio for synthesized retro sound effects
- `localStorage` for settings and local stats
- Firebase (Authentication with Google sign-in + Cloud Firestore) for the
  online daily streak

## Project structure

```
src/
  App.jsx          game UI: board, panels, clock, history, settings, auth
  i18n.js          Indonesian / English UI text
  styles.css       retro playful theme
  sound.js         WebAudio blips
  firebase.js      Firebase app, Auth and Firestore setup
  chess/
    engine.js      rules, move generation, SAN, evaluation, AI search
tests/
  engine.test.mjs  25 rule and AI tests, run with plain Node
```

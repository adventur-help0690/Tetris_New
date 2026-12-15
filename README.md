# Modern Tetris - HTML (v0.6.0.1)

A browser-based modern Tetris game built with HTML canvas and vanilla JavaScript.

## Features

- 10-column by 20-visible-row playfield with a 20-row hidden buffer
- Seven-bag piece randomization
- Five-piece next queue
- Single-use hold system
- Ghost piece
- Super Rotation System (SRS) for J, L, S, T, Z, and I pieces
- 180-degree rotation support
- 500 ms lock delay with up to 15 successful lock resets
- DAS, ARR, and soft-drop handling
- Configurable handling, multiple keybindings per action, and custom sprite-sheet/background images
- T-spin and other piece-spin detection
- Back-to-back chains, combos, all clears, and animated action feedback
- Five game modes

## Running the Game

- Play the game online at [here](https://adventur-help0690.github.io/Tetris_New/).

- Open `MainMenu.html` in a modern desktop browser, or serve the project directory with any local static file server.

- Running a local server with Python 3:
```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000/MainMenu.html`.

## Account

Open `Account.html` to create an account or log in with Firebase email/password authentication. Creating an account while playing as a guest links the email/password credential to the guest identity.

Guest play uses Firebase Anonymous Authentication and records activity in Firestore. Best scores are saved per game mode and shown on the mode cards; linking an email/password account preserves the guest's scores. The account-creation reminder appears after seven days from the guest account's creation. A scheduled Cloud Function deletes anonymous accounts and their saved scores after seven days without recorded activity (within the next hourly run). Enable Anonymous and Email/Password sign-in in Firebase Authentication, create a Firestore database, then deploy the rules and cleanup function with `firebase deploy --only firestore:rules,functions`. Scheduled Functions require a Firebase project with billing enabled.

## Controls

| Action | Key |
|---|---|
| Move left | Left Arrow |
| Move right | Right Arrow |
| Soft drop | Down Arrow |
| Clockwise rotation | Up Arrow or X |
| 180-degree rotation | A |
| Counterclockwise rotation | Z |
| Hard drop | Space |
| Hold piece | C or Shift |

Movement uses an 8-frame DAS delay and a 0.6-frame ARR. Holding a key keeps moving after the DAS delay. Soft drop moves pieces downward faster and awards 1 point per dropped row. Hard drop awards 2 points per dropped row.

Open **Settings** to adjust DAS, ARR, and soft-drop speed, or to add and remove any number of keybindings for each action. The Appearance tab accepts one sprite sheet and lets you choose whether its eight equal-sized square sprites are arranged horizontally or vertically. Sprites are expected in Z, L, O, S, I, J, T, and garbage order; sprite size and spacing are detected automatically. You can also choose a background image; **Use default** restores the original colors and plain background. Settings are saved in browser storage.

## Hold and Piece Queue

- Each new bag contains one I, J, L, O, S, T, and Z piece in shuffled order.
- The next queue shows and draws from five upcoming pieces.
- Pressing Hold exchanges the active piece with the held piece.
- The hold piece can only be used once per piece lock. Holding another piece does not become available again until the next piece has locked.
- The first hold stores the current piece and immediately spawns the next queued piece.

## Ghost Piece

A translucent version of the active piece is rendered at the lowest position its shape can currently occupy. It helps visualize where the piece will land without affecting collision or scoring.

## Rotation and Wall Kicks

The game uses SRS wall kick tables for J, L, S, T, Z, and I tetrominoes. Clockwise, counterclockwise, and 180-degree rotations try the appropriate kick offsets if the base rotation is blocked.

The O piece is not rotated. A successful rotation is tracked for spin detection. Horizontal movement invalidates the most recent rotation for spin purposes.

## Locking

- A piece locks after it has been grounded for 500 ms.
- Pieces may reset the lock timer up to 15 times by being moved or rotated while grounded.
- A hard drop locks the piece immediately.
- Locking a piece above the 20-row buffer or with every block in the hidden top area ends the game.

## Line Clears and Spin Detection

Ordinary line clear points are:

| Clear | Base points |
|---|---:|
| Single | 100 |
| Double | 300 |
| Triple | 500 |
| Tetris (4 lines) | 800 |

T-spin base points are:

| T-spin result | 0 lines | 1 line | 2 lines | 3 lines |
|---|---:|---:|---:|---:|
| Mini T-spin | 100 | 200 | 400 | 0 |
| Full T-spin | 400 | 800 | 1200 | 1600 |

For JLSTZ pieces, the game reports a piece spin when the piece is rotated into a position where all four movement directions are blocked. T pieces use a corner-based T-spin check:

- Three or more occupied corners with the front-facing corners filled qualifies as a T-spin.
- A qualifying two-corner state can be a T-spin or mini T-spin based on the occupied corners and the rotation kick used.

## Scoring

- Soft drop: 1 point per row
- Hard drop: 2 points per row
- Line and spin clears: base clear points multiplied by the current level
- Back-to-back: 50% of the base clear points is added at the back-to-back level
- Combo: a consecutive line-clear chain adds `base clear points * combo count * level`
- All clear: additional points are awarded when the board is completely empty

All-clear bonus values are:

| Cleared in one lock | Bonus |
|---|---:|
| 1 line | 800 |
| 2 lines | 1200 |
| 3 lines | 1800 |
| 4 lines | 2000 |

These bonuses are multiplied by the current level.

### Back-to-Backs

Tetrises, T-spins, and all clears are back-to-back eligible. Consecutive eligible clears continue the chain and receive the back-to-back bonus. A non-eligible line clear resets the chain.

### Combos

The first line clear starts a combo state. Each subsequent consecutive line clear increases the combo count. The counter resets when a piece locks without clearing a line.

### Line Sending

Line sends use the following base values:

| Clear | Lines sent |
|---|---:|
| Single | 0 |
| Double | 1 |
| Triple | 2 |
| Tetris | 4 |
| T-spin Single / Double / Triple | 2 / 4 / 6 |
| Mini T-spin Single / Double | 0 / 1 |
| All clear | +10 |

Combo bonuses are +0 at combo 0, +1 at combos 1–2, +2 at 3–4, +3 at 5–6, +4 at 7–8, and +5 from combo 9 onward. Back-to-back chains add `floor(sqrt(chain count)) - 1` lines, with a minimum bonus of zero. Thus, the bonus is +1 at x4–x8, +2 at x9–x15, +3 at x16–x24, and continues increasing at square-number thresholds. Clears that send zero lines do not display a number. Sent-line totals accumulate for the margin period, which resets on every line clear; the number counts up smoothly near the cleared piece and scales up to a maximum size. The total is visual feedback only; it is not sent to another player.

## Levels and Gravity

Endless and Blitz modes increase the level by 1 every 10 cleared lines. 40 Lines, 20G, and 20 TSD keep the level at 1.

Gravity begins at 60 frames per row. The frame count decreases through levels 1–15 as follows:

`60, 48, 38, 30, 24, 19, 15, 12, 9, 7, 5, 4, 3, 2, 1`

In 20G mode, pieces fall all the way down immediately.

## Game Modes

### 40 Lines

- Goal: clear 40 lines as quickly as possible.
- The Lines panel shows the remaining line count.
- Finishing before the lines reach zero displays **Finish**.

### Blitz

- Goal: score as many points as possible.
- The game lasts 2 minutes.
- Levels advance every 10 cleared lines.
- The timer displays the remaining time, rounded upward.
- **Time Up** ends the run.

### 20G

- Goal: clear 40 lines.
- Gravity is forced to maximum; pieces drop instantly.
- Clearing 40 lines displays **Finish**.

### 20 TSD

- Goal: clear 40 lines exclusively with T-spin Doubles.
- The Lines panel shows remaining TSD lines.
- A clear must be exactly two lines and must be detected as a T-spin.
- Any different clear ends the run with **Game Over**.
- Completing 40 lines displays **Finish**.

### Endless

- Goal: play indefinitely and build the highest score.
- Levels advance every 10 cleared lines.
- The timer shows elapsed play time.
- The run ends on a top-out or lock-out.

## Start and End Flow

- Choose a mode with the selector in the right panel.
- Press **Start** to begin a 3-second countdown.
- On completion or game-over, the overlay shows **Finish**, **Time Up**, or **Game Over**.
- Press **Restart** to play again with the selected mode.

Action text fades out after 3 seconds and can include:

- Single, Double, Triple, or Tetris
- T-spin or piece-spin names
- Combo count
- Back-to-back chain count
- All Clear
- Debug score points

## Development and Test Configuration

The source includes two flags near the top of `scripts.js`:

- `testing = true` starts with a custom test board and puts an O piece at the start of the first bag.
- `DEBUGGING = true` displays awarded clear points in the action text.

Set `testing` to `false` for an ordinary empty starting board, or set `DEBUGGING` to `false` to hide debug score text.

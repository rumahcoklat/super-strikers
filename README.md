[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/rumahcoklat/super-strikers/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/rumahcoklat/super-strikers/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An entry for the [Make the best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600) on make.fun.

# Super Strikers — Mini Soccer Cup

A complete, polished arcade soccer game that runs in any desktop browser
from plain static files. No build step, no libraries, no network requests,
no external assets — serve `game/` and play.

## The game

**Blues (you) vs Reds (CPU) — 6-a-side, 2-minute match, most goals wins.**

- **Title screen** with animated ball, big logo, and a full how-to-play card.
- **Full match flow:** kick-off → live play → goal celebrations → full-time
  whistle → result screen (win / draw / lose) with match stats → play again.
- **Real gameplay, not a demo:** dribbling, passing, shooting, sprinting,
  player switching, an AI opponent that attacks, defends, passes and shoots,
  and goalkeepers that track the ball, make saves and punt clearances.
- **Match clock** counts down from 2:00 (turns red under 15 seconds);
  the match ends on the whistle and the result screen shows shots,
  possession and total goals.

## How to play

| Input | Action |
|---|---|
| WASD / Arrow keys | Move the active player (yellow ring + arrow) |
| SPACE | Shoot toward the opponent goal |
| Z | Pass to the best-placed teammate |
| SHIFT | Sprint |
| C | Switch to another player |
| CLICK the pitch | Kick the ball toward the mouse (aim your shots!) |
| P / ESC | Pause / resume |
| M | Sound on/off |
| R / ENTER | Restart after full time |

You are **BLUE** and attack to the **right**. Control automatically switches
to the Blue player nearest the ball; press C to switch manually.

## What's inside

- **Stadium:** floodlit stands with an animated crowd (it jumps when you
  score), advertising boards, mowed pitch stripes, full line markings
  (centre circle, penalty boxes, corner arcs), and goals with real net mesh.
- **Ball physics:** friction, wall bounces, lifted shots (the ball rises and
  its shadow shrinks), spin, dribble control, deflections and goalkeeper
  parries.
- **Juice:** goal banner with screen shake, confetti rain, crowd wave,
  synthesized whistle / kick / goal sounds (WebAudio, no audio files).
- **HUD:** scoreboard with team colours, live clock, and a controls bar.

## How to run

1. Serve the `game/` folder with any static HTTP server, for example:
   `npx serve game` or `python3 -m http.server --directory game 8080`.
2. Open `http://localhost:8080` in a desktop browser (Chrome, Edge,
   Firefox, Safari).
3. Click **KICK OFF** or press **ENTER**.

## Code layout

The game is split into one clear job per file under `game/src/`:

| File | Job |
|---|---|
| `config.js` | Field geometry, teams, formation, match constants |
| `util.js` | Small pure helpers (clamp, distance, clock format) |
| `state.js` | The single shared mutable game state + crowd |
| `input.js` | Keyboard and mouse input |
| `audio.js` | Synthesized WebAudio sound effects |
| `physics.js` | Ball physics and every way the ball moves |
| `ai.js` | The CPU brain (goalkeepers, dribbling, passing, defending) |
| `game.js` | The match flow (kick-off, live play, goals, full time) |
| `render.js` | Everything drawn on the canvas |
| `main.js` | Entry point: canvas, input wiring, 60 fps loop |

`main.ts` at the repo root is the make.fun hand-in program: it copies
`game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and
writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`
library.

## Screenshots

| Screen | File |
|---|---|
| Title / menu | `screenshots/1-menu.png` |
| Gameplay | `screenshots/2-gameplay.png` |
| Goal celebration | `screenshots/3-goal.png` |
| Full-time result | `screenshots/4-fulltime.png` |

## License

MIT — see `LICENSE`.

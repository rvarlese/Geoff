# Geoff the Seagull

A webcam-controlled game projected on a wall. See [PLAN.md](PLAN.md).

**Now at M2:** the whole game in plain shapes, on the keyboard. Body controls join it in M3.

The look is approved: `art/still-frame.png` is the reference for the M4 artwork.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer, and Chrome.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in Chrome and press Enter to play with the keyboard. Press T on the start
screen for the camera tracking test; allow the camera. Its first run downloads the pose model, so it
needs internet. The keys below from V down belong to that test.

## Keys

| Key | Action |
|---|---|
| Enter / Esc | Play / back to start screen |
| T | Camera tracking test (from the start screen) |
| `[` / `]` | Adjust camera lag (used once the body controls join) |
| Up / Down / Space | Flap / sink (hold) / poo |
| V | Swap the flying test and the camera |
| D / F / Q | Tracking panel / fullscreen / change model |
| A | Ask the camera for 16:9 or 4:3 |
| 1–7 | Pick which recording (PLAN.md section 6) |
| C | Recording an adult or a child |
| R | Record (5s countdown, stops by itself) / stop early |

Recordings download as `.jsonl` files. Keep them in `recordings/`, which git ignores.

## Tests

```bash
npm test
```

Put recordings in `recordings/` and the tests also play each one back through the detector and print
its counts. Thresholds are in `src/gestures/signals.ts`. The course is in `src/game/course.ts` and the
rules are at the top of `src/game/game.ts`.

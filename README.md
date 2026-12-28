# Geoff the Seagull

A webcam-controlled game projected on a wall. See [PLAN.md](PLAN.md).

**Now at M3:** the whole game in plain shapes, played with your body or the keyboard. Needs tuning on a real wall.

The look is approved: `art/still-frame.png` is the reference for the M4 artwork. M4 has started: Geoff and
the strolling man are drawn (`src/render/art/`); everything else is still plain shapes.

## Run it

Needs [Node.js](https://nodejs.org) 22 or newer, and Chrome.

```bash
npm install
npm run dev
```

Open http://localhost:5173 in Chrome, press Enter and allow the camera. The first run downloads the
pose model, so it needs internet.

Each go starts with a pre-flight check: stand on the X with arms out, flap three times, lift a leg.
Enter skips a step. With no camera, skip through and play with the keys.

## Keys

| Key | Action |
|---|---|
| Enter / Esc | Play (or skip a pre-flight step) / back to start screen |
| T | Camera tracking test (from the start screen) |
| `[` / `]` | Adjust camera lag (body controls only) |
| Up / Down / Space | Flap / sink (hold) / poo |
| V | Swap the flying test and the camera |
| D / F / Q | Camera view or tracking panel / fullscreen / change model |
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

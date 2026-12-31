# Geoff the Seagull

A webcam-controlled game projected on a wall. See [PLAN.md](PLAN.md).

**Now at M5:** high scores, the umbrella man, the Mayor and offline play are in. Body controls still need
tuning on a real wall.

**Before a party:** run `npm run dev` once with internet. It saves the pose models into `public/mediapipe/`, and
after that the game needs no wifi. High scores are kept in Chrome on that laptop.

The look follows the approved `art/still-frame.png`. Drawing is in `src/render/art/`, sound in
`src/render/sound.ts` (synthesised, so there is nothing to license). Fonts: Luckiest Guy (Apache 2.0) and
Caveat Brush (OFL).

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
| W | Use the next webcam (remembered) |
| S | Test the sound (title screen shows the result) |
| M | Sound off / on |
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

## Changed since PLAN.md
Agreed after playing it. Where these differ from the plan, these win.
- A countdown ring, three beeps and "NOW!" warn when to lift a leg. Narrow targets are wider, giving about a third of a second.
- Each flap lifts more (0.44 H/s, was 0.40), and a swoop starts downwards at once.
- **No lampposts or bunting, so no bonks.** Height is rewarded instead: from low one blob falls, from the middle three,
  from high five, reaching further each time. Everyone caught scores, plus 100 for each extra person.
- The marker and countdown ring are replaced by a **splat zone** on the pavement: anyone touching it when the poo
  lands is hit. It widens smoothly as Geoff climbs.
- Less flapping: each flap lifts more (0.66 H/s) and gliding sinks half as fast (0.05 H/s).
- Calmer: the town scrolls more slowly (0.17 to 0.23 W/s), there are fewer people, and each bag of chips has room
  around it. Arms must stay down for 0.6 s to swoop, so a resting flap no longer cancels the climb.
- The warm-up now practises a low poo, a high one and a swoop for chips, and the title cards show the same.
- Geoff shouts "BRAWKK!" when he sees chips, and again when he grabs food.
- A reminder to lift a leg or swoop shows mid-screen at the first sighting, and again after misses. The game
  slows to 60% while it is up.
- Children giggle when they see him, and cry when hit or robbed of
  their ice cream.
- A family of three, a pram (the hood takes the hit) and an old lady with a handbag.
- Geoff can swoop through someone's hand to steal an ice cream, chips or a sausage: 150 points and one poo back.
  Doing that and pooing on the same person pays 100 more.

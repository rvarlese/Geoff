# Geoff the Seagull: build plan

A webcam-controlled game projected on a wall. You are Geoff. Flap your arms to fly along a British seaside town, dodge the lampposts, and lift a leg to poo on people.

Nothing is built yet. All numbers are first guesses to tune against real play. None of them has been measured.

---

## 0. Using this plan

1. Create a new project folder and save this file in it as `PLAN.md`.
2. Copy in `reference/paint-bomb-duel.html`, which has a working camera, MediaPipe and tracking-panel setup.
3. If Hoppers has been started, copy its tracking, recorder and replay code into `reference/hoppers/`. Prefer it to the Paint Bomb version, because it is built for one player.
4. First prompt for Claude Code:

   > Read PLAN.md and everything in reference/. Build milestone M0 only, then stop and tell me how to test it. Ask me before changing anything in section 2.

**Working with Ross:** he is a design director, so look and feel matter as much as mechanics. Agree design changes with him before building them. Be direct when something won't work. Stop at the end of each milestone so he can play it.

---

## 1. The game in one minute

- Geoff flies left to right along the seafront. The town scrolls by itself.
- **Flap** to climb. **Hold your arms out** to glide. **Drop your arms** to sink.
- **Lift either leg** to poo. A marker on the ground shows where it will land.
- Lampposts, bunting and other hazards force Geoff up and down.
- Flying high scores more per hit but is harder to aim. Flying low is easier to aim but full of obstacles, and it's where the chips are.
- A run lasts about 60 seconds and ends with Geoff landing on the chip shop roof. The highest score wins.

**The tone is cheeky, not gross.** Think saucy seaside postcard: big splats, outraged faces, nobody hurt.

---

## 2. Decisions

### From Ross

| Decision |
|---|
| The game is called Geoff the Seagull, and it is controlled by webcam |
| Geoff flies along a seaside town |
| The goal is to poo on people |
| Lifting a leg triggers the poo |
| Flapping helps Geoff avoid lampposts and other obstacles |
| One player at a time, taking turns for the high score |
| Hitting an obstacle costs feathers, combo and a moment of control, but never ends the run |
| Poo is limited, and Geoff refills by eating chips |
| The look is a saucy, old-fashioned seaside postcard |

### Working defaults (proposed, not yet confirmed by Ross)

| # | Proposal | Why |
|---|---|---|
| 1 | Auto-scroll; the player only controls height | Flapping, balancing and aiming are enough to think about |
| 2 | Holding arms out glides | Non-stop flapping for 60 seconds is exhausting. Gliding is the rest. |
| 3 | Fixed 60-second course, same for everyone | Fair scores, and short enough for tired arms |
| 4 | A landing marker shows where the poo will hit | Makes aiming learnable and hides camera lag (section 4.3) |
| 5 | One lift gives one poo; the foot must come down before the next | Prevents a held leg from firing constantly |
| 6 | Geoff's wings copy the player's arms live | This is what makes you feel like the seagull |

---

## 3. Body controls

This is the riskiest part, so it gets built and proven first (M1).

Use MediaPipe pose landmarks. Divide every distance by **torso length** (mid-shoulder to mid-hip) so it works for any height or distance. Image y increases downwards, so take care with signs.

### 3.1 Flap (climb)

- Signal: average wrist height relative to the shoulders. Landmarks: shoulders 11/12, elbows 13/14, wrists 15/16.
- A flap is a **downstroke**: wrists reach roughly shoulder height or above, then travel down by at least 0.4 torso lengths within 0.5s.
- Fire as soon as the downstroke passes the threshold. Don't wait for the bottom, because that adds lag.
- Bigger flaps may give slightly more lift, within a cap. Small flaps must still work, because arms get tired.
- Re-arm when the wrists rise again.
- If a wrist is lost, use the elbow. If one arm is lost, use the other.

### 3.2 Glide and sink

- **Glide:** wrists within about 0.35 torso lengths of shoulder height, held out to the sides. Slow sink.
- **Sink:** arms by the sides. Fast sink, used to swoop for chips.
- Smooth the change between them so Geoff doesn't twitch mid-flap.

### 3.3 Leg lift (poo)

- Signal: **the height difference between the two ankles** (landmarks 27/28), divided by torso length. Trigger at about 0.25.
- Comparing the ankles catches a knee raised in front and a foot kicked back. It also ignores jumping, where both feet rise together.
- If the ankles are poorly tracked, fall back to the difference in knee height (25/26), with its own threshold.
- Re-arm when the difference falls below about 0.12. Cooldown about 350ms.
- **Keep the lift small.** The player is flapping on one leg, so a low lift must count. Never reward holding the leg up or lifting it higher.

### 3.4 When tracking drops out

- Ignore landmarks with visibility below about 0.5.
- If the body is lost, Geoff glides level on autopilot. After about 2 seconds, pause and show "Where's Geoff gone?"
- If the tracked body suddenly jumps across the frame, a bystander has probably been picked up. Treat it as tracking lost.

### 3.5 Pre-flight check

A short, funny warm-up before each run that also tests the setup:

1. **"Stand on the X."** Wait until head, wrists and both feet are visible with arms out. If not, say "step back" or "move left".
2. **"Flap three times."** Geoff takes off from a bollard.
3. **"Lift a leg."** Geoff hits a practice target.

Use the measured movement to adjust thresholds for that player, within sensible limits.

---

## 4. Game mechanics

Units: **H** is screen height, **W** is screen width. Geoff sits at 25% of W.

### 4.1 Flight

| Setting | Start value |
|---|---|
| Gravity | 0.9 H/s² |
| Flap | Sets upward speed to 0.40 H/s (sets, not adds) |
| Fastest sink, gliding | 0.10 H/s |
| Fastest sink, arms down | 0.45 H/s |
| Flying range | 0.20 H to 0.95 H, with soft limits |
| Scroll speed | 0.22 W/s, rising to 0.28 W/s |

On paper, one flap every 1.3 seconds or so holds height while gliding, and two flaps a second climbs 0.4 H in about 2.3 seconds. Obstacles are visible for about 2.7 to 3.4 seconds, so **never demand a climb of more than 0.4 H for one obstacle.**

### 4.2 Obstacles

Always leave a clear, generous gap. Make collision shapes smaller than the artwork.

- **First version:** lampposts (fly over) and bunting strung high across the prom (fly under).
- **Later:** kites, rival gulls, the pier sign, a helter-skelter, beach balls.

On a hit: a bonk, a puff of feathers, about 0.6 seconds of wobble, combo lost, 1.5 seconds of immunity.

### 4.3 The poo

- It falls under its own gravity, about 1.6 H/s², and keeps Geoff's forward speed.
- From 0.7 H up it takes about 0.9 seconds to land. From 0.25 H up, about 0.6 seconds.
- **Landing marker:** draw it on the ground ahead of Geoff by `scrollSpeed x (fallTime + cameraLag)`.
- Including camera lag matters. The poo then lands where the marker was *when the player lifted their leg*, not when the computer noticed. Start with lag at 150ms and add `[` and `]` keys to nudge it.
- The marker pulses when lined up with a target. Aim for targets as they will be on landing, because some of them walk.
- Be generous with hits, about 1.3 times the target's width.

### 4.4 Targets

| Target | Behaviour | Points |
|---|---|---|
| Stroller | Walks slowly | 100 |
| Sunbather | Stays still, a wide target | 50 |
| Ice cream eater | Stands still; a direct hit on the cone is a bonus | 150, cone 300 |
| Umbrella man (later) | Umbrella blocks it from above; hit him when he lowers it | 250 |
| The Mayor (later) | Appears once, near the end, mid-speech | 1000 |

Every target needs a distinct **reaction**. That is where most of the laughs are, so spend animation time there.

### 4.5 Scoring and chips

- **Height multiplier** when the poo is released: x1 low, x2 middle, x3 high.
- **Combo:** each hit in a row adds 10%, up to +50%. A miss or a bonk resets it.
- **Tank:** Geoff starts full with 5. Each bag of chips he eats adds 2. Chips are the only refill.
- **Chips** sit low, so Geoff has to swoop for them. Flying through a bag eats it. Place one at least every 8 seconds, never right beside a lamppost, so an empty Geoff is never stuck for long.
- **Show the tank on Geoff:** his belly gets rounder as it fills. Back it up with five simple icons on screen. When empty, a leg lift gives a sad little parp.
- **End screen:** score, people hit, best combo and a silly rank, such as "Menace of the Prom".
- Keep a high-score table with names in localStorage.

### 4.6 The course

Authored data, not random. Store obstacles, targets and chips in a list with positions so they are easy to edit.

| Time | Place | What happens |
|---|---|---|
| 0-8s | Harbour | Open sky, easy still targets |
| 8-22s | Promenade | First lampposts, strollers, first chips |
| 22-28s | Beach | Few obstacles, lots of sunbathers, rest your arms |
| 28-44s | Pier | Lampposts and bunting mixed |
| 44-50s | Bandstand | Breather, dense crowd |
| 50-60s | High street | Fastest section, then land on the chip shop |

---

## 5. Look, sound and feel

**Direction: a saucy, old-fashioned British seaside postcard.** Use plain shapes until M4, but have Ross approve one still frame of the finished look during M2, before any other art is made.

- **Drawing:** hand-inked outlines and painted colour. Larger-than-life characters, red noses, knotted hankies, stripy bathing suits, scandalised expressions.
- **Printing:** warm cream paper, slightly faded inks, a little misaligned colour and dot texture. Keep texture light on moving things, or it will shimmer when projected.
- **Captions:** short, hand-lettered reactions such as "Oi!" and "Well, I never!"
- **End screen:** a postcard from Geoff, headed "Wish you weren't here", with the score as the message and the rank as the postmark.
- **Keep it fit for kids:** cheeky slapstick. No nudity or adult jokes, and don't make anyone's body the punchline. The joke is their outrage.
- **Original work only.** Take the general style, and don't copy any real postcard or artist's characters.
- **Contrast problem to solve in the still frame:** a white gull and white poo on a pale sky will vanish on a projected wall. Use a strong turquoise or sunset sky, a darker prom, and a thick dark outline on Geoff and the poo.
- Keep artwork readable from 3 metres. Few words, big type.
- Geoff is smug, slightly overweight and never sorry.
- **Sound:** squawk, flap, whistle as it falls, splat, outraged "Oi!", waves, a fairground organ that speeds up.
- All characters, art and sound must be original or properly licensed.

---

## 6. Technical approach

- **Stack:** Vite, TypeScript, Canvas 2D, Vitest. No game engine or backend. Runs in Chrome on Ross's laptop.
- **Keep four parts separate:**
  - `tracking/`: camera and MediaPipe in, landmarks out
  - `gestures/`: landmarks in; flap, glide, sink and poo out. No drawing or game code.
  - `game/`: rules and physics at a fixed 60 steps a second. Knows nothing about the camera.
  - `render/`: drawing and sound
- The keyboard and the body must send the **same input events**, so the game can be built and tested without a camera.

### Reuse from the earlier games

- `@mediapipe/tasks-vision@0.10.14`, `PoseLandmarker`, `VIDEO` mode, GPU, `numPoses: 1`.
- Default to the Full model, fall back to Lite. Camera at 1280x720, 30fps or better.
- Load MediaPipe with a dynamic `import()` in try/catch, so a failed download can't break the page.
- Only run detection when `video.currentTime` has changed.
- Resizing a canvas wipes it. Keep offscreen canvases at a fixed size.
- Port the tracking panel: mirrored preview, skeleton, fps, model name, low-light and low-fps warnings. Add live flap and leg-lift meters with their thresholds.

### Keys

| Key | Action |
|---|---|
| Enter / Esc | Start / back to start screen |
| Up (tap) | Flap |
| Down (hold) | Sink (otherwise glide) |
| Space | Poo |
| F / D / Q | Fullscreen / tracking panel / change model |
| R | Record movement |
| `[` / `]` | Adjust camera lag |

### Record and replay

`R` saves the landmarks for every frame, with timestamps, to a file. Tests play the file back through the gesture code, so tuning doesn't mean flapping about each time.

Record each of these separately, with an adult and with a child:

1. 10 flaps
2. 10 leg lifts, 5 each side, arms still
3. 10 leg lifts **while flapping**
4. 20 seconds of flapping with both feet down
5. 10 seconds of gliding
6. 10 seconds of shuffling and stepping about
7. 5 jumps

---

## 7. Milestones

| | Build | Done when |
|---|---|---|
| **M0** | Project, camera, pose tracking, tracking panel, recorder | Ross sees his skeleton, including both feet, at 25fps or better |
| **M1** | Flap, glide, sink and leg-lift detection, with replay tests. A plain test screen: a dot that flies and drops dots. | At least 9 of 10 flaps and 9 of 10 leg lifts register, including while flapping. No poos in recordings 1, 4, 5 and 7, and at most one in recording 6. |
| **M2** | The whole game in plain shapes, on keyboard: scrolling, lampposts, bunting, three targets, marker, chips, scoring, 60-second course | A full run is playable, and fun, on keyboard. Ross has approved a still frame of the look. |
| **M3** | Connect body controls, pre-flight check, tracking-loss handling, tune on the real wall | An adult and a child each finish a run without help, and want another go |
| **M4** | Geoff, town and people artwork, reactions, sound | Ross signs off the look |
| **M5** | High scores, umbrella man, the Mayor, all files bundled to run without wifi | Ready for a party |

**Checkpoint after M1.** If flapping while lifting a leg is awkward, unreliable or makes kids topple, change the controls before building the game. First fallback: allow the leg lift only while gliding. Second: a quick squat to poo.

---

## 8. Known risks

| Risk | Plan |
|---|---|
| Players wobble on one leg while flapping | Small lift counts, clear floor space, no socks on hard floors, test early |
| Feet out of shot or hard to see | Pre-flight check, camera further back or tilted, knee fallback |
| Arms go out of shot | Check with arms fully out; about 2.5 to 3m from the camera is a starting guess |
| Tired arms | Gliding, breathers in the course, small flaps count |
| Dim room blurs movement | Lamp on the player, not the wall; low-light warning |
| Spectators picked up by the camera | Keep them out of shot; treat sudden jumps as tracking lost |

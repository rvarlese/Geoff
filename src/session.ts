// One go: the pre-flight check, then the run. It joins the gestures to the game and watches for
// the player going missing. No camera or drawing code, so tests can drive it.
import { fallTime, Game, RULES, tier } from './game/game';
import { FLIGHT, STEP } from './game/flight';
import { Detector } from './gestures/detector';
import { framing, type Framing } from './gestures/framing';
import { Presence } from './gestures/presence';
import { signals, THRESHOLDS } from './gestures/signals';
import type { InputEvent } from './input';
import type { PoseFrame } from './tracking/landmarks';

export type Phase = 'stand' | 'flap' | 'leg' | 'high' | 'swoop' | 'go' | 'flying';

export const PREFLIGHT = {
  flaps: 3,
  /** hold the pose this long */
  standFor: 1,
  /** nobody stays stuck on a step longer than this */
  giveUp: 20,
  goFor: 1.5,
  /** how high Geoff waits for the first, low poo */
  practiceY: 0.43,
  /** what one flap adds while learning to go high, and where that stops */
  climb: 0.16,
  top: 0.72,
  /** where the swoop starts */
  swoopFrom: 0.72,
  // Easier than in play while we learn the player, and the limits of what we then set.
  flapDrop: { min: 0.3, max: 0.45 },
  ankleLift: { min: 0.18, max: THRESHOLDS.ankleLift },
};

/** Seconds without the player before Geoff flies himself, and before the game pauses. */
export const LOST = { autopilot: 0.3, pause: 2, back: 0.5 };

const clamp = (n: number, { min, max }: { min: number; max: number }) => Math.min(max, Math.max(min, n));

export class Session {
  phase: Phase = 'stand';
  /** seconds spent in this phase */
  phaseTime = 0;
  game = new Game();
  flaps = 0;
  /** seconds since the practice poo, or null before it */
  dropped: number | null = null;
  /** Geoff's height during the warm-up */
  y = PREFLIGHT.practiceY;
  /** where the practice poo was let go */
  from = PREFLIGHT.practiceY;
  /** seconds since a practice poo was tried from too low */
  tooLow: number | null = null;
  /** seconds since the practice chips were grabbed */
  grabbed: number | null = null;
  private climbTo = PREFLIGHT.practiceY;
  private legDone = false;
  private armsDown = false;
  framing: Framing = { ok: false, say: 'Stand on the X' };
  paused = false;

  private detector = new Detector(16 / 9);
  private presence = new Presence();
  private held = 0;
  private wrists: number[] = [];
  private legPeak = 0;
  /** true once the camera has seen the player; keyboard-only goes never pause */
  private body = false;
  private unseen = 0;
  private backFor = 0;

  constructor(private lag = 0.15) {
    this.detector.tune = { flapDrop: PREFLIGHT.flapDrop.min, ankleLift: PREFLIGHT.ankleLift.min };
  }

  get tune() {
    return this.detector.tune;
  }

  /** Arm height for Geoff's wings, or null to animate them from the flight. */
  get arms() {
    return this.unseen > LOST.autopilot ? null : this.detector.wrist;
  }

  frame(raw: PoseFrame, aspect: number) {
    if (aspect !== this.detector.aspect) {
      const tune = this.detector.tune;
      this.detector = new Detector(aspect);
      this.detector.tune = tune;
    }
    const frame = this.presence.filter(raw, aspect);
    if (frame.landmarks) {
      this.body = true;
      this.unseen = 0;
    }
    if (this.phase === 'stand') this.framing = framing(frame.landmarks, aspect);
    const events = this.detector.push(frame);
    if (this.phase === 'flap' && this.detector.wrist !== null) this.wrists.push(this.detector.wrist);
    if (this.phase === 'leg') this.legPeak = Math.max(this.legPeak, signals(frame.landmarks, aspect).legLift ?? 0);
    events.forEach((e) => this.input(e, true));
  }

  /** The keyboard and the body both come through here. */
  input(e: InputEvent, fromBody = false) {
    if (e.type === 'sink') this.armsDown = e.on;
    if (this.paused) return;
    if (this.phase === 'flying') {
      this.game.lag = fromBody || this.body ? this.lag : 0;
      this.game.apply(e);
    } else if (this.phase === 'flap' && e.type === 'flap') {
      this.game.noises.push({ name: 'flap' });
      if (++this.flaps >= PREFLIGHT.flaps) this.fitFlap();
    } else if (this.phase === 'high' && e.type === 'flap') {
      this.game.noises.push({ name: 'flap' });
      this.climbTo = Math.min(PREFLIGHT.top, this.climbTo + PREFLIGHT.climb);
    } else if ((this.phase === 'leg' || this.phase === 'high') && e.type === 'poo' && this.dropped === null) {
      this.dropped = 0;
      this.from = this.y;
      this.tooLow = null;
      this.game.noises.push({ name: 'drop', length: this.fallsFor });
    }
  }

  /** how long the practice poo takes to reach the heads below */
  private get fallsFor() {
    return fallTime(this.from - 0.15);
  }

  /** Enter: move on without finishing this step. */
  skip() {
    if (this.phase === 'stand') this.next('flap');
    else if (this.phase === 'flap') this.next('leg');
    else if (this.phase === 'leg') this.next('high');
    else if (this.phase === 'high') this.next('swoop');
    else if (this.phase === 'swoop') this.next('go');
    else if (this.phase === 'go') this.next('flying');
  }

  step(dt = STEP) {
    this.watch(dt);
    if (this.paused) return;
    if (this.phase === 'flying') return this.game.step(dt);
    this.phaseTime += dt;
    if (this.phase === 'stand') {
      this.held = this.framing.ok && this.unseen < LOST.autopilot ? this.held + dt : 0;
      if (this.held >= PREFLIGHT.standFor) this.next('flap');
    } else if (this.phase === 'flap') {
      if (this.phaseTime >= PREFLIGHT.giveUp) this.next('leg');
    } else if (this.phase === 'leg' || this.phase === 'high') {
      this.practisePoo(dt);
    } else if (this.phase === 'swoop') {
      this.practiseSwoop(dt);
    } else if (this.phaseTime >= PREFLIGHT.goFor) this.next('flying');
  }

  private practisePoo(dt: number) {
    if (this.tooLow !== null) this.tooLow += dt;
    if (this.phase === 'high' && this.dropped === null) this.y += (this.climbTo - this.y) * Math.min(1, dt * 6);
    const nextPhase = this.phase === 'leg' ? 'high' : 'swoop';
    if (this.dropped === null) {
      if (this.phaseTime >= PREFLIGHT.giveUp) this.next(nextPhase);
      return;
    }
    const lands = this.fallsFor;
    if (this.dropped < lands && this.dropped + dt >= lands) this.game.noises.push({ name: 'splat' }, { name: 'oi' });
    this.dropped += dt;
    // a moment after it lands, by which time the lift has peaked
    if (this.dropped < lands + 1) return;
    if (this.phase === 'leg') {
      this.fitLeg();
      this.next('high');
    } else if (tier(this.from) === 3 || this.phaseTime >= PREFLIGHT.giveUp) this.next('swoop');
    else {
      // not high enough for the big one: go again
      this.dropped = null;
      this.tooLow = 0;
    }
  }

  private practiseSwoop(dt: number) {
    if (this.grabbed !== null) {
      this.grabbed += dt;
      if (this.grabbed >= 1.2) this.next('go');
      return;
    }
    // a second to read what to do, then arms down dives
    if (this.armsDown && this.phaseTime > 1) this.y -= FLIGHT.armsDownSink * dt;
    if (this.y <= RULES.snatchY) {
      this.y = RULES.snatchY;
      this.grabbed = 0;
      this.game.noises.push({ name: 'snatch' }, { name: 'chips' }, { name: 'brawk' });
    } else if (this.phaseTime >= PREFLIGHT.giveUp) this.next('go');
  }

  /** how far the practice poo has fallen */
  get dropY() {
    if (this.dropped === null) return null;
    return Math.max(FLIGHT.ground, this.from - (FLIGHT.pooGravity * this.dropped ** 2) / 2);
  }

  private next(phase: Phase) {
    // a skipped or timed-out step leaves that movement at the plan's own threshold
    if (this.phase === 'flap' && this.flaps < PREFLIGHT.flaps) this.tune.flapDrop = THRESHOLDS.flapDrop;
    if (this.phase === 'leg' && this.dropped === null) this.tune.ankleLift = THRESHOLDS.ankleLift;
    else if (this.phase === 'leg') this.legDone = true;
    if (phase === 'flying') {
      if (this.flaps < PREFLIGHT.flaps) this.tune.flapDrop = THRESHOLDS.flapDrop;
      if (!this.legDone) this.tune.ankleLift = THRESHOLDS.ankleLift;
    }
    this.phase = phase;
    this.phaseTime = 0;
    this.dropped = null;
    this.tooLow = null;
    this.from = this.y = this.climbTo = phase === 'swoop' || phase === 'go' ? PREFLIGHT.swoopFrom : PREFLIGHT.practiceY;
  }

  /** Half of how far this player's wrists travel, within limits. */
  private fitFlap() {
    const sorted = [...this.wrists].sort((a, b) => a - b);
    const travel = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] - sorted[Math.floor(sorted.length * 0.05)] : 0;
    this.tune.flapDrop = travel ? clamp(travel * 0.5, PREFLIGHT.flapDrop) : THRESHOLDS.flapDrop;
    this.next('leg');
  }

  /** Comfortably under this player's own lift, and never more than the plan's 0.25. */
  private fitLeg() {
    this.tune.ankleLift = this.legPeak ? clamp(this.legPeak * 0.6, PREFLIGHT.ankleLift) : THRESHOLDS.ankleLift;
  }

  private watch(dt: number) {
    // once the run is over, the player is free to wander off
    if (!this.body || this.game.state === 'done' || (this.phase !== 'flying' && this.phase !== 'go')) return;
    const found = this.unseen < LOST.autopilot;
    this.unseen += dt;
    this.game.autopilot = this.unseen >= LOST.autopilot;
    if (this.unseen >= LOST.pause) this.paused = true;
    this.backFor = found ? this.backFor + dt : 0;
    if (this.paused && this.backFor >= LOST.back) this.paused = false;
  }
}

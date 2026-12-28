// One go: the pre-flight check, then the run. It joins the gestures to the game and watches for
// the player going missing. No camera or drawing code, so tests can drive it.
import { fallTime, Game } from './game/game';
import { FLIGHT, STEP } from './game/flight';
import { Detector } from './gestures/detector';
import { framing, type Framing } from './gestures/framing';
import { Presence } from './gestures/presence';
import { signals, THRESHOLDS } from './gestures/signals';
import type { InputEvent } from './input';
import type { PoseFrame } from './tracking/landmarks';

export type Phase = 'stand' | 'flap' | 'leg' | 'go' | 'flying';

export const PREFLIGHT = {
  flaps: 3,
  /** hold the pose this long */
  standFor: 1,
  /** nobody stays stuck on a step longer than this */
  giveUp: 20,
  goFor: 1.5,
  /** how high Geoff waits over the practice target */
  practiceY: 0.6,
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
    if (this.paused) return;
    if (this.phase === 'flying') {
      this.game.lag = fromBody || this.body ? this.lag : 0;
      this.game.apply(e);
    } else if (this.phase === 'flap' && e.type === 'flap') {
      this.game.noises.push({ name: 'flap' });
      if (++this.flaps >= PREFLIGHT.flaps) this.fitFlap();
    } else if (this.phase === 'leg' && e.type === 'poo' && this.dropped === null) {
      this.dropped = 0;
      this.game.noises.push({ name: 'drop', length: fallTime(PREFLIGHT.practiceY - 0.15) });
    }
  }

  /** Enter: move on without finishing this step. */
  skip() {
    if (this.phase === 'stand') this.next('flap');
    else if (this.phase === 'flap') this.next('leg');
    else if (this.phase === 'leg') this.next('go');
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
    } else if (this.phase === 'leg') {
      if (this.dropped !== null) {
        const lands = fallTime(PREFLIGHT.practiceY - 0.15);
        if (this.dropped < lands && this.dropped + dt >= lands) this.game.noises.push({ name: 'splat' }, { name: 'oi' });
        this.dropped += dt;
        // a moment after it lands, by which time the lift has peaked
        if (this.dropped >= fallTime(PREFLIGHT.practiceY) + 0.8) {
          this.fitLeg();
          this.next('go');
        }
      } else if (this.phaseTime >= PREFLIGHT.giveUp) this.next('go');
    } else if (this.phaseTime >= PREFLIGHT.goFor) this.next('flying');
  }

  /** how far the practice poo has fallen */
  get dropY() {
    if (this.dropped === null) return null;
    return Math.max(FLIGHT.ground, PREFLIGHT.practiceY - (FLIGHT.pooGravity * this.dropped ** 2) / 2);
  }

  private next(phase: Phase) {
    // a skipped or timed-out step leaves that movement at the plan's own threshold
    if (this.phase === 'flap' && this.flaps < PREFLIGHT.flaps) this.tune.flapDrop = THRESHOLDS.flapDrop;
    if (this.phase === 'leg' && this.dropped === null) this.tune.ankleLift = THRESHOLDS.ankleLift;
    if (phase === 'flying') {
      if (this.flaps < PREFLIGHT.flaps) this.tune.flapDrop = THRESHOLDS.flapDrop;
      if (this.dropped === null) this.tune.ankleLift = THRESHOLDS.ankleLift;
    }
    this.phase = phase;
    this.phaseTime = 0;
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

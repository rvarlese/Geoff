// Landmarks in; flap, sink and poo out. No drawing and no game code.
import type { InputEvent } from '../input';
import type { PoseFrame } from '../tracking/landmarks';
import { signals, THRESHOLDS as T, type Signals } from './signals';

/** A gap this long in tracking throws away what we were in the middle of. */
const LOST_MS = 300;

/** The thresholds the pre-flight check may adjust for one player. */
export interface Tune {
  flapDrop: number;
  ankleLift: number;
}

export class Detector {
  private wrists: { t: number; h: number }[] = [];
  private raw: number[] = [];
  private flapArmed = true;
  private trough = 0;

  private lowSince: number | null = null;
  private sinking = false;

  private legArmed = true;
  private legSource: Signals['legSource'] = null;
  private legFrames = 0;
  private legFiredAt = -Infinity;

  private lastSeen: number | null = null;

  tune: Tune = { flapDrop: T.flapDrop, ankleLift: T.ankleLift };
  /** smoothed wrist height, for Geoff's wings; null while the arms are not seen */
  wrist: number | null = null;

  /** @param aspect image width / height */
  constructor(public aspect: number) {}

  push(frame: PoseFrame): InputEvent[] {
    const s = signals(frame.landmarks, this.aspect);
    const events: InputEvent[] = [];
    if (s.wristHeight === null) this.wrist = null;
    if (s.wristHeight === null && s.legLift === null) {
      // autopilot: glide while the body is missing
      if (this.lastSeen !== null && frame.t - this.lastSeen > LOST_MS) {
        this.lastSeen = null;
        this.wrists = [];
        this.raw = [];
        this.lowSince = null;
        this.legFrames = 0;
        if (this.sinking) events.push({ type: 'sink', on: false });
        this.sinking = false;
      }
      return events;
    }
    this.lastSeen = frame.t;
    if (s.wristHeight !== null) this.arms(frame.t, s.wristHeight, events);
    this.leg(frame.t, s, events);
    return events;
  }

  private arms(t: number, height: number, events: InputEvent[]) {
    // median of three frames, so that one bad frame cannot fake a stroke
    this.raw.push(height);
    if (this.raw.length > 3) this.raw.shift();
    const h = [...this.raw].sort((a, b) => a - b)[Math.floor(this.raw.length / 2)];

    this.wrist = h;
    this.wrists.push({ t, h });
    while (this.wrists[0].t < t - T.flapWindowMs) this.wrists.shift();

    if (this.flapArmed) {
      const peak = Math.max(...this.wrists.map((w) => w.h));
      if (peak >= T.flapTop && peak - h >= this.tune.flapDrop) {
        // a higher wing gives a little more lift
        const strength = 1 + Math.min(0.15, Math.max(0, peak) * 0.2);
        events.push({ type: 'flap', strength });
        this.flapArmed = false;
        this.trough = h;
      }
    } else {
      this.trough = Math.min(this.trough, h);
      if (h - this.trough >= T.flapRearm) {
        this.flapArmed = true;
        this.wrists = [{ t, h }];
      }
    }

    // the bottom of a flap passes through "arms down", so sinking needs them to stay there
    if (h < T.sinkOn) this.lowSince ??= t;
    else this.lowSince = null;
    if (!this.sinking && this.lowSince !== null && t - this.lowSince >= T.sinkHoldMs) {
      this.sinking = true;
      events.push({ type: 'sink', on: true });
    } else if (this.sinking && h > T.sinkOff) {
      this.sinking = false;
      events.push({ type: 'sink', on: false });
    }
  }

  private leg(t: number, s: Signals, events: InputEvent[]) {
    if (s.legLift === null) {
      this.legFrames = 0;
      return;
    }
    if (!this.legArmed) {
      // after an ankle lift, a low knee reading (ankle briefly hidden) must not re-arm it
      const comparable = s.legSource === this.legSource || s.legSource === 'ankles' || t - this.legFiredAt > 1000;
      // re-arm at the plan's proportion of the trigger (0.12 to 0.25)
      const rearm = s.legSource === 'knees' ? T.kneeRearm : this.tune.ankleLift * (T.ankleRearm / T.ankleLift);
      if (comparable && s.legLift < rearm) this.legArmed = true;
      return;
    }
    const trigger = s.legSource === 'knees' ? T.kneeLift : this.tune.ankleLift;
    this.legFrames = s.legLift >= trigger ? this.legFrames + 1 : 0;
    // two frames in a row, so that one bad frame cannot fire
    if (this.legFrames >= 2 && t - this.legFiredAt >= T.cooldownMs) {
      events.push({ type: 'poo' });
      this.legArmed = false;
      this.legSource = s.legSource;
      this.legFiredAt = t;
      this.legFrames = 0;
    }
  }
}

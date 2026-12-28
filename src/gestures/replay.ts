// Play a recording back through the detector and judge it against PLAN.md milestone M1.
import type { Take } from '../tracking/recorder';
import type { PoseFrame } from '../tracking/landmarks';
import type { InputEvent } from '../input';
import { Detector } from './detector';

export interface Count {
  flaps: number;
  poos: number;
}

export function count(events: InputEvent[], into: Count = { flaps: 0, poos: 0 }): Count {
  for (const e of events) {
    if (e.type === 'flap') into.flaps++;
    if (e.type === 'poo') into.poos++;
  }
  return into;
}

export function replay(frames: PoseFrame[], aspect: number): Count {
  const detector = new Detector(aspect);
  return count(frames.flatMap((f) => detector.push(f)));
}

/**
 * Pass or fail. 10 poos means 9 or 10; 10 flaps means 9 to 11. Poos must not happen otherwise (one is allowed while
 * shuffling). Stray flaps are reported but the plan does not fail a take for them.
 */
export function judge(take: Take, got: Count): boolean {
  const near = (want: number) => (n: number) => n >= want - 1 && n <= want;
  // one extra flap is allowed: dropping your arms at the end is itself a downstroke
  if (take.flaps === 10 && (got.flaps < 9 || got.flaps > 11)) return false;
  if (take.poos === 10) return near(10)(got.poos);
  return got.poos <= (take.poos ?? Infinity);
}

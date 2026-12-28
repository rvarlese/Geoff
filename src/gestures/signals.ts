// The raw movement signals from PLAN.md section 3. No detection yet (that is M1), just the numbers
// the meters show. All distances are divided by torso length.
import { LM, seen, type Landmark } from '../tracking/landmarks';

export const THRESHOLDS = {
  flapDrop: 0.4,
  glideBand: 0.35,
  ankleLift: 0.25,
  ankleRearm: 0.12,
  /** Not in the plan: a first guess, to be tuned in M1. */
  kneeLift: 0.15,
};

export interface Signals {
  /** Average wrist height above the shoulders (negative = below). */
  wristHeight: number | null;
  /** Height difference between the ankles, or the knees when an ankle is hidden. */
  legLift: number | null;
  legSource: 'ankles' | 'knees' | null;
}

const NONE: Signals = { wristHeight: null, legLift: null, legSource: null };

/** @param aspect image width / height, so that x and y distances are in the same units */
export function torsoLength(lm: Landmark[], aspect: number): number | null {
  const ids = [LM.shoulderL, LM.shoulderR, LM.hipL, LM.hipR];
  if (!ids.every((i) => seen(lm[i]))) return null;
  const dx = ((lm[LM.shoulderL][0] + lm[LM.shoulderR][0]) - (lm[LM.hipL][0] + lm[LM.hipR][0])) / 2;
  const dy = ((lm[LM.shoulderL][1] + lm[LM.shoulderR][1]) - (lm[LM.hipL][1] + lm[LM.hipR][1])) / 2;
  const length = Math.hypot(dx * aspect, dy);
  return length > 0.01 ? length : null;
}

export function signals(lm: Landmark[] | null, aspect: number): Signals {
  const torso = lm && torsoLength(lm, aspect);
  if (!lm || !torso) return NONE;
  const shoulderY = (lm[LM.shoulderL][1] + lm[LM.shoulderR][1]) / 2;

  const arms: number[] = [];
  for (const [wrist, elbow] of [[LM.wristL, LM.elbowL], [LM.wristR, LM.elbowR]]) {
    const p = seen(lm[wrist]) ? lm[wrist] : seen(lm[elbow]) ? lm[elbow] : null;
    if (p) arms.push((shoulderY - p[1]) / torso);
  }
  const wristHeight = arms.length ? arms.reduce((a, b) => a + b, 0) / arms.length : null;

  const diff = (a: number, b: number) => (seen(lm[a]) && seen(lm[b]) ? Math.abs(lm[a][1] - lm[b][1]) / torso : null);
  const ankles = diff(LM.ankleL, LM.ankleR);
  const knees = ankles === null ? diff(LM.kneeL, LM.kneeR) : null;

  return {
    wristHeight,
    legLift: ankles ?? knees,
    legSource: ankles !== null ? 'ankles' : knees !== null ? 'knees' : null,
  };
}

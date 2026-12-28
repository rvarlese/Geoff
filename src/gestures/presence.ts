// Keeps hold of the player. A body that leaps across the picture is somebody else (PLAN.md 3.4).
import { LM, seen, type PoseFrame } from '../tracking/landmarks';
import { torsoLength } from './signals';

/** more than this many torso lengths between two frames is not one person moving */
const JUMP = 1;
/** after this long without the player, whoever is there is accepted */
const FORGET_MS = 3000;

export class Presence {
  private centre: { x: number; y: number; torso: number } | null = null;
  private seenAt = -Infinity;

  /** The frame as it is, or with no landmarks if this is not our player. */
  filter(frame: PoseFrame, aspect: number): PoseFrame {
    const lm = frame.landmarks;
    const torso = lm && torsoLength(lm, aspect);
    if (!lm || !torso || !seen(lm[LM.hipL]) || !seen(lm[LM.hipR])) return { t: frame.t, landmarks: null };
    const x = ((lm[LM.hipL][0] + lm[LM.hipR][0]) / 2) * aspect;
    const y = (lm[LM.hipL][1] + lm[LM.hipR][1]) / 2;
    const last = this.centre;
    if (last && frame.t - this.seenAt < FORGET_MS && Math.hypot(x - last.x, y - last.y) > JUMP * last.torso)
      return { t: frame.t, landmarks: null };
    this.centre = { x, y, torso };
    this.seenAt = frame.t;
    return frame;
  }
}

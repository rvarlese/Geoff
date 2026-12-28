import { LM, type Landmark, type PoseFrame } from '../src/tracking/landmarks';

export const FPS = 30;
const TORSO = 0.25;

export interface Pose {
  /** wrist height above the shoulders, in torso lengths */
  wrist: number;
  /** how far each foot is off the floor, in torso lengths */
  footL: number;
  footR: number;
}

export function pose({ wrist = 0, footL = 0, footR = 0 }: Partial<Pose>): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => [0.5, 0.5, 0, 0]);
  const put = (i: number, x: number, y: number) => (lm[i] = [x, y, 0, 1]);
  put(LM.nose, 0.5, 0.2);
  for (const [side, x, foot] of [['L', 0.55, footL], ['R', 0.45, footR]] as const) {
    const out = side === 'L' ? 1 : -1;
    put(LM[`shoulder${side}`], x, 0.3);
    put(LM[`elbow${side}`], x + out * 0.08, 0.3 - (wrist * TORSO) / 2);
    put(LM[`wrist${side}`], x + out * 0.15, 0.3 - wrist * TORSO);
    put(LM[`hip${side}`], x, 0.55);
    put(LM[`knee${side}`], x, 0.7 - (foot * TORSO) / 2);
    put(LM[`ankle${side}`], x, 0.85 - foot * TORSO);
  }
  return lm;
}

export function move(seconds: number, at: (s: number) => Partial<Pose>, startMs = 0): PoseFrame[] {
  return Array.from({ length: Math.round(seconds * FPS) }, (_, i) => ({
    t: startMs + (i * 1000) / FPS,
    landmarks: pose(at(i / FPS)),
  }));
}

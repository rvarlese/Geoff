/** One MediaPipe pose landmark: x and y are 0..1 of the image (y grows downwards). */
export type Landmark = [x: number, y: number, z: number, visibility: number];

export interface PoseFrame {
  /** performance.now() in ms */
  t: number;
  /** 33 landmarks, unmirrored, or null when nobody is found */
  landmarks: Landmark[] | null;
}

export const VIS_MIN = 0.5;

export const LM = {
  nose: 0,
  shoulderL: 11, shoulderR: 12,
  elbowL: 13, elbowR: 14,
  wristL: 15, wristR: 16,
  hipL: 23, hipR: 24,
  kneeL: 25, kneeR: 26,
  ankleL: 27, ankleR: 28,
  heelL: 29, heelR: 30,
  toeL: 31, toeR: 32,
} as const;

/** Trusted only if MediaPipe is confident AND the point is inside the picture. It guesses off-screen feet. */
export function seen(p: Landmark | undefined): boolean {
  return !!p && p[3] >= VIS_MIN && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1;
}

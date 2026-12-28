// "Stand on the X": can the camera see all of the player, with their arms out?
import { LM, seen, type Landmark } from '../tracking/landmarks';
import { signals, torsoLength } from './signals';

export interface Framing {
  ok: boolean;
  say: string;
}

export function framing(lm: Landmark[] | null, aspect: number): Framing {
  const no = (say: string) => ({ ok: false, say });
  if (!lm || !torsoLength(lm, aspect)) return no('Stand on the X');
  if (![LM.nose, LM.wristL, LM.wristR, LM.ankleL, LM.ankleR].every((i) => seen(lm[i]))) return no('Step back');
  // The picture is unmirrored, so its right-hand side is the player's left.
  const x = (lm[LM.hipL][0] + lm[LM.hipR][0]) / 2;
  if (x > 0.64) return no('Move right');
  if (x < 0.36) return no('Move left');
  const torso = torsoLength(lm, aspect)!;
  const span = (Math.abs(lm[LM.wristL][0] - lm[LM.wristR][0]) * aspect) / torso;
  if (Math.abs(signals(lm, aspect).wristHeight!) > 0.6 || span < 1.8) return no('Arms out wide');
  return { ok: true, say: 'Hold it there…' };
}

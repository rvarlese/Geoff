// The mirrored camera view with the skeleton on top.
import { LM, seen, type Landmark } from '../tracking/landmarks';

const BONES = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24],
  [23, 25], [25, 27], [24, 26], [26, 28], [27, 29], [29, 31], [31, 27], [28, 30], [30, 32], [32, 28],
];
const JOINTS = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
const FEET: number[] = [LM.ankleL, LM.ankleR];

export function drawPreview(canvas: HTMLCanvasElement, video: HTMLVideoElement, lm: Landmark[] | null) {
  const w = video.videoWidth;
  const h = video.videoHeight;
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.save();
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  if (lm) {
    const unit = h / 720;
    ctx.lineCap = 'round';
    for (const [a, b] of BONES) {
      if (!seen(lm[a]) || !seen(lm[b])) continue;
      for (const [colour, width] of [['#14101f', 10], ['#7dffb2', 5]] as const) {
        ctx.strokeStyle = colour;
        ctx.lineWidth = width * unit;
        ctx.beginPath();
        ctx.moveTo(lm[a][0] * w, lm[a][1] * h);
        ctx.lineTo(lm[b][0] * w, lm[b][1] * h);
        ctx.stroke();
      }
    }
    for (const i of JOINTS) {
      const foot = FEET.includes(i);
      ctx.beginPath();
      ctx.arc(lm[i][0] * w, lm[i][1] * h, (foot ? 12 : 7) * unit, 0, Math.PI * 2);
      // hollow = not trusted
      if (seen(lm[i])) {
        ctx.fillStyle = foot ? '#ff6b5c' : '#ffc933';
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,.7)';
        ctx.lineWidth = 3 * unit;
        ctx.stroke();
      }
    }
  }
  ctx.restore();
}

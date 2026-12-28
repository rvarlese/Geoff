// What is drawn around the run: the pre-flight check, the pause card and the small camera view.
import { PREFLIGHT, type Session } from '../session';
import { FLIGHT } from '../game/flight';
import { fallTime } from '../game/game';
import { bubble } from './art/paint';
import { drawGeoff } from './art/geoff';
import { drawStroller } from './art/stroller';
import { drawGame, wingAngle } from './game';

const W = 1600;
const H = 900;
const INK = '#14101f';

export interface CameraView {
  /** mirrored picture with skeleton, or null without a camera */
  picture: HTMLCanvasElement | null;
  status: string;
  /** show the small view during the run (D) */
  inset: boolean;
}

export function drawSession(canvas: HTMLCanvasElement, s: Session, camera: CameraView) {
  if (s.phase === 'flying') drawGame(canvas, s.game, s.arms);
  else drawPreflight(canvas, s, camera);
  const c = canvas.getContext('2d')!;
  if (s.phase === 'flying' && camera.inset) {
    drawPicture(c, camera.picture, W - 420, H - 250, 400, 225);
    words(c, camera.status, W - 30, H - 262, 26, '#fff4dc', 'right');
  }
  if (s.paused) {
    c.fillStyle = 'rgba(20,16,31,.75)';
    c.fillRect(0, 0, W, H);
    words(c, "Where's Geoff gone?", W / 2, 180, 110);
    drawPicture(c, camera.picture, W / 2 - 400, 240, 800, 450);
    words(c, 'Stand back on the X', W / 2, 790, 60, '#ffc933');
  }
}

function drawPreflight(canvas: HTMLCanvasElement, s: Session, camera: CameraView) {
  if (canvas.width !== W) {
    canvas.width = W;
    canvas.height = H;
  }
  const c = canvas.getContext('2d')!;
  const X = (x: number) => x * W;
  const Y = (y: number) => (1 - y) * H;
  c.fillStyle = '#17a9b8';
  c.fillRect(0, 0, W, H);
  c.fillStyle = '#3b3350';
  c.fillRect(0, Y(0.09), W, H * 0.09);

  const title = {
    stand: 'Stand on the X',
    flap: 'Flap three times',
    leg: 'Lift a leg',
    go: 'Off you go!',
    flying: '',
  }[s.phase];
  words(c, title, W / 2, 130, 100);

  // the player, mirrored, with the X under their feet
  drawPicture(c, camera.picture, 660, 200, 900, 506);
  if (s.phase === 'stand') {
    c.lineCap = 'round';
    for (const [colour, width] of [[INK, 30], ['#ffc933', 16]] as const) {
      c.strokeStyle = colour;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(1070, 660);
      c.lineTo(1150, 692);
      c.moveTo(1150, 660);
      c.lineTo(1070, 692);
      c.stroke();
    }
    words(c, s.framing.say, 1110, 780, 70, s.framing.ok ? '#7dffb2' : '#ffc933');
  }
  if (camera.status) words(c, camera.status, 1110, 860, 32);

  const wing = s.arms === null ? 0.1 : wingAngle(s.arms);
  const gx = X(FLIGHT.x);
  if (s.phase === 'stand' || s.phase === 'flap') {
    // Geoff climbs off his bollard with each flap
    const y = 0.25 + s.flaps * 0.13;
    c.fillStyle = INK;
    c.fillRect(gx - 34, Y(0.19), 68, Y(0.09) - Y(0.19));
    drawGeoff(c, gx, Y(y), { wing, tank: 5 });
    if (s.phase === 'flap') words(c, `${s.flaps} of ${PREFLIGHT.flaps}`, gx, 260, 70, '#ffc933');
  } else {
    const hit = s.dropY !== null && s.dropY <= 0.25;
    // a practice target who cannot be missed
    const since = s.dropped === null ? 0 : Math.max(0, s.dropped - fallTime(PREFLIGHT.practiceY - 0.15));
    drawStroller(c, gx, Y(FLIGHT.ground), hit ? s.phaseTime : 0, hit ? since : null);
    if (s.dropY !== null && !hit) {
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(gx, Y(s.dropY), 14, 19, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    if (hit) bubble(c, gx + 190, Y(0.34), 150, 76, gx + 90, Y(0.27), 'Oi!!', 62);
    drawGeoff(c, gx, Y(PREFLIGHT.practiceY), { wing, tank: s.dropped === null ? 5 : 4, cocked: s.dropped !== null && s.dropped < 0.45 });
  }
  words(c, 'Enter skips this step', 30, H - 24, 28, '#fff4dc', 'left');
}

/** the camera picture, fitted inside a box */
function drawPicture(c: CanvasRenderingContext2D, picture: HTMLCanvasElement | null, x: number, y: number, w: number, h: number) {
  c.fillStyle = INK;
  c.fillRect(x, y, w, h);
  if (!picture?.width) return;
  const k = Math.min(w / picture.width, h / picture.height);
  c.drawImage(picture, x + (w - picture.width * k) / 2, y + (h - picture.height * k) / 2, picture.width * k, picture.height * k);
}

function words(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, colour = '#fff4dc', align: CanvasTextAlign = 'center') {
  c.font = `900 ${size}px system-ui, sans-serif`;
  c.textAlign = align;
  c.lineJoin = 'round';
  c.lineWidth = size / 5;
  c.strokeStyle = INK;
  c.strokeText(text, x, y);
  c.fillStyle = colour;
  c.fillText(text, x, y);
}

// What is drawn around the run: the pre-flight check, the pause card and the small camera view.
import { PREFLIGHT, type Session } from '../session';
import { FLIGHT } from '../game/flight';
import { fallTime, RULES, tier, zoneHalf } from '../game/game';
import { words } from './art/paint';
import { drawMum } from './art/people';
import { drawChips, drawPoo, drawZone } from './art/props';
import { drawPaper, drawTown } from './art/town';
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
  drawTown(c, 0, s.phaseTime);
  const title = {
    stand: 'Stand on the X',
    flap: 'Flap three times',
    leg: 'Lift a leg',
    high: 'Flap high, then poo',
    swoop: 'Arms down to swoop',
    go: 'Off you go!',
    flying: '',
  }[s.phase];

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
  } else if (s.phase === 'swoop' || s.phase === 'go') {
    const grabbed = s.grabbed !== null || s.phase === 'go';
    if (!grabbed) {
      drawChips(c, gx, Y(RULES.chipY));
      words(c, '▼', gx + 130, Y(0.45) + Math.sin(s.phaseTime * 7) * 18, 80, '#ffc933');
    }
    const diving = !grabbed && s.y < PREFLIGHT.swoopFrom;
    drawGeoff(c, gx, Y(s.y), { wing: diving ? 1.1 : wing, tank: 5, tilt: diving ? 0.45 : 0 });
    if (grabbed) {
      drawChips(c, gx + 92, Y(s.y) - 8);
      if (s.phase === 'swoop') words(c, 'Got them!', gx + 80, Y(s.y) - 150, 66, '#ffc933');
    }
  } else {
    practise(c, s, gx, Y, wing);
  }
  drawPaper(c);
  words(c, title, W / 2, 140, 100);
  words(c, 'Enter skips this step', 44, H - 36, 28, undefined, 'left');
}

/** one man for the low poo, a whole family for the high one */
function practise(c: CanvasRenderingContext2D, s: Session, gx: number, Y: (y: number) => number, wing: number) {
  const ground = Y(FLIGHT.ground);
  const high = s.phase === 'high';
  const landed = s.dropped !== null && s.dropped >= fallTime(s.from - 0.15);
  const since = landed ? s.dropped! - fallTime(s.from - 0.15) : 0;
  const size = tier(s.from);
  const hitFor = (offset: number) => (landed && Math.abs(offset) <= (size - 1) * 100 ? since : null);
  drawZone(c, gx, zoneHalf(s.dropped === null ? s.y : s.from) * W, s.dropped === null ? 'idle' : 'now', s.phaseTime);
  if (high) {
    const look = { splat: true, hat: 'cap' as const };
    drawStroller(c, gx - 110, ground, s.phaseTime, hitFor(-110), { ...look, shirt: '#d98a6a', trousers: '#4a5a8a' });
    drawStroller(c, gx, ground, s.phaseTime, hitFor(0), { ...look, size: 0.62, crying: true, shirt: '#f0b429' });
    drawMum(c, gx + 110, ground, hitFor(110), true);
  } else drawStroller(c, gx, ground, landed ? s.phaseTime : 0, hitFor(0));

  if (s.dropY !== null && !landed) {
    const fan = Math.min(1, (s.from - s.dropY) / Math.max(0.01, s.from - 0.2));
    const blobs = size * 2 - 1;
    for (let i = 0; i < blobs; i++) {
      const side = blobs === 1 ? 0 : (i / (blobs - 1)) * 2 - 1;
      drawPoo(c, gx + side * fan * zoneHalf(s.from) * W, Y(s.dropY + (i % 2) * 0.035));
    }
  }
  drawGeoff(c, gx, Y(s.y), { wing, tank: 5, cocked: s.dropped !== null && s.dropped < 0.45 });
  // beside him, clear of the heading above and the heads below
  if (landed) words(c, size === 3 ? 'The whole lot!' : size === 2 ? 'Not bad!' : 'Low: one blob', gx + 110, Y(s.y) + 120, 52, '#ffc933', 'left');
  else if (s.tooLow !== null && s.tooLow < 2.5) words(c, 'Flap higher!', gx + 110, Y(s.y) + 120, 62, '#ffc933', 'left');
}

/** the camera picture, fitted inside a box */
function drawPicture(c: CanvasRenderingContext2D, picture: HTMLCanvasElement | null, x: number, y: number, w: number, h: number) {
  c.fillStyle = INK;
  c.fillRect(x, y, w, h);
  if (!picture?.width) return;
  const k = Math.min(w / picture.width, h / picture.height);
  c.drawImage(picture, x + (w - picture.width * k) / 2, y + (h - picture.height * k) / 2, picture.width * k, picture.height * k);
}

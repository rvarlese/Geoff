// The seaside behind the action. Each place has its own skyline, drifting past at half speed.
import { PLACES } from '../../game/course';
import { distanceAt } from '../../game/game';
import { CREAM, INK, RED, YELLOW, flat, line, oval, shape, words, type Ctx } from './paint';

export const W = 1600;
export const H = 900;
/** screen y where the pavement starts */
const PROM = 812;
/** screen y of the horizon */
const SEA = 610;

function layer(draw: (c: Ctx) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  draw(canvas.getContext('2d')!);
  return canvas;
}

/** a repeatable pseudo-random number, so the paper grain is the same every time */
const noise = (i: number) => {
  const v = Math.sin(i * 127.1) * 43758.5453;
  return v - Math.floor(v);
};

let sky: HTMLCanvasElement | null = null;
let paper: HTMLCanvasElement | null = null;

function paintSky(c: Ctx) {
  const g = c.createLinearGradient(0, 0, 0, SEA);
  g.addColorStop(0, '#0c7f9c');
  g.addColorStop(0.7, '#2aaeb2');
  g.addColorStop(1, '#f2c88f');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(29,20,48,.07)';
  for (let y = 0; y < SEA; y += 11)
    for (let x = (y / 11) % 2 ? 5 : 0; x < W; x += 11) c.fillRect(x, y, 3, 3);
}

/** grain and the cream border: they never move, so they cannot shimmer */
function paintPaper(c: Ctx) {
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = i % 2 ? 'rgba(90,60,30,.10)' : 'rgba(255,245,220,.10)';
    c.fillRect(noise(i) * W, noise(i + 0.5) * H, 2, 2);
  }
  c.strokeStyle = CREAM;
  c.lineWidth = 32;
  c.strokeRect(0, 0, W, H);
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.strokeRect(17, 17, W - 34, H - 34);
}

export function drawPaper(c: Ctx) {
  c.drawImage((paper ??= layer(paintPaper)), 0, 0);
}

const CLOUD = 'M0 40C-6 12 26 2 46 14C54-22 112-26 128 8C150-12 194 0 190 26C222 22 232 56 204 62L18 64C-12 66-18 44 0 40Z';

// ---------- scenery, each drawn standing on (0, 0) ----------
type Scenery = (c: Ctx, variant: number) => void;

const boat: Scenery = (c, v) => {
  line(c, 'M0-30V-190', 7);
  shape(c, 'M6-184L70-60H6Z', v % 2 ? CREAM : '#d98a6a', 4);
  shape(c, 'M-6-160L-52-60H-6Z', CREAM, 4);
  shape(c, 'M-84-44H88L60 0H-60Z', v % 2 ? RED : '#2f7fa0', 5);
  line(c, 'M-76-28H78', 5, CREAM);
};

const lighthouse: Scenery = (c) => {
  shape(c, 'M-42 0L-28-230H28L42 0Z', CREAM, 5);
  for (const y of [-190, -120, -50]) line(c, `M-30 ${y}H30`, 22, RED);
  shape(c, 'M-24-230V-266H24V-230Z', '#ffe08a', 5);
  shape(c, 'M-34-266L0-298L34-266Z', RED, 5);
};

const house: Scenery = (c, v) => {
  const wall = ['#d77f6f', '#8fb8a8', '#e2b45c', '#a98cb8'][v % 4];
  const tall = 170 + (v % 3) * 30;
  shape(c, `M-68 0V${-tall}H68V0Z`, wall, 5);
  shape(c, `M-78 ${-tall}L0 ${-tall - 56}L78 ${-tall}Z`, v % 2 ? '#7a3f55' : '#5b3552', 5);
  for (let row = 0; row < 2; row++)
    for (const x of [-44, 12]) {
      const y = -tall + 26 + row * 62;
      shape(c, `M${x} ${y + 10}q16-14 32 0v34h-32Z`, '#f3d37a', 3, 2);
      line(c, `M${x + 16} ${y}v44`, 2);
    }
};

const hut: Scenery = (c, v) => {
  const colour = [RED, '#2f7fa0', YELLOW, '#6f9f6a'][v % 4];
  shape(c, 'M-52 0V-112H52V0Z', CREAM, 5);
  for (const x of [-36, -6, 24]) flat(c, `M${x} -112h14V0h-14Z`, colour);
  line(c, 'M-52 0V-112H52V0', 5);
  shape(c, 'M-64-108L0-164L64-108Z', colour, 5);
  shape(c, 'M-20 0V-66H20V0Z', CREAM, 4);
  shape(c, oval(0, -130, 10), CREAM, 3);
};

const pierEnd: Scenery = (c, v) => {
  for (let x = -110; x <= 110; x += 44) line(c, `M${x} 0l${x % 88 ? -7 : 7} -66`, 6);
  shape(c, 'M-130-80H130V-64H-130Z', '#7a3f55', 4);
  if (v % 2) {
    // helter-skelter
    shape(c, 'M-34-80L-18-220H18L34-80Z', CREAM, 4);
    for (const y of [-106, -146, -186]) line(c, `M-30 ${y + 14}L28 ${y - 8}`, 11, RED);
    shape(c, 'M-28-220L0-258L28-220Z', RED, 4);
    line(c, 'M0-258v-26');
    shape(c, 'M0-284l34 9-34 10Z', YELLOW, 3);
  } else {
    shape(c, 'M-66-80V-130Q0-190 66-130V-80Z', '#d98a6a', 4);
    line(c, 'M0-162v-30');
    shape(c, 'M0-192l30 8-30 9Z', RED, 3);
  }
};

const bandstand: Scenery = (c) => {
  shape(c, 'M-110 0V-30H110V0Z', '#7a3f55', 5);
  for (const x of [-92, -46, 0, 46, 92]) line(c, `M${x}-30V-150`, 9, CREAM);
  shape(c, 'M-124-150Q-70-168-40-196Q0-236 40-196Q70-168 124-150Z', '#4f8f80', 5);
  line(c, 'M0-218v-30', 5);
  shape(c, oval(0, -254, 9), YELLOW, 4);
  line(c, 'M-124-150q20 22 41 0q20 22 41 0q20 22 42 0q20 22 41 0q20 22 41 0q20 22 42 0', 4, CREAM);
};

const shop: Scenery = (c, v) => {
  const [name, wall] = [['ROCK', '#d77f6f'], ['TEAS', '#8fb8a8'], ['GIFTS', '#a98cb8'], ['BAIT', '#e2b45c']][v % 4];
  shape(c, 'M-92 0V-214H92V0Z', wall, 5);
  for (const x of [-64, 26]) shape(c, `M${x}-190h38v48h-38Z`, '#f3d37a', 3, 2);
  shape(c, 'M-78-128H78V-96H-78Z', CREAM, 4);
  words(c, name, 0, -101, 30, RED);
  shape(c, 'M-92-92H92L104-62H-104Z', CREAM, 4);
  for (let x = -80; x < 80; x += 46) flat(c, `M${x}-92h22l2 30h-24Z`, RED);
  shape(c, 'M-60-56h54v56h-54ZM14-56h46v36h-46Z', '#f3d37a', 4, 2);
};

const SKYLINES: Record<string, { draw: Scenery[]; every: number; foot: number }> = {
  Harbour: { draw: [boat, boat, lighthouse], every: 2.4, foot: 700 },
  Promenade: { draw: [house], every: 1.45, foot: PROM - 40 },
  Beach: { draw: [hut], every: 1.25, foot: PROM - 34 },
  Pier: { draw: [pierEnd], every: 3.1, foot: 720 },
  Bandstand: { draw: [bandstand, house], every: 2.6, foot: PROM - 40 },
  'High Street': { draw: [shop], every: 1.7, foot: PROM - 26 },
};

/** everything behind the people: sky, sea, skyline, railings and pavement */
export function drawTown(c: Ctx, distance: number, time: number) {
  c.drawImage((sky ??= layer(paintSky)), 0, 0);
  for (const [x, y, s] of [[90, 150, 1], [760, 95, 0.75], [1250, 250, 0.55]]) {
    c.save();
    c.translate(((((x - distance * W * 0.08) % 1900) + 1900) % 1900) - 260, y);
    c.scale(s, s);
    shape(c, CLOUD, CREAM, 3, 5);
    c.restore();
  }

  c.fillStyle = '#11697c';
  c.fillRect(0, SEA, W, PROM - SEA);
  for (const [x, y] of [[60, 640], [300, 690], [560, 628], [820, 700], [1060, 650], [1340, 672]]) {
    c.save();
    c.translate(((((x - distance * W * 0.2) % 1700) + 1700) % 1700) - 70, y + Math.sin(time * 2 + x) * 3);
    line(c, 'M0 0q22-14 44 0t44 0t44 0', 5, '#8fd3cc');
    c.restore();
  }

  const beachFrom = distanceAt(22);
  const beachTo = distanceAt(28);
  const sand = (from: number, to: number) => {
    const x = (d: number) => (0.25 + (d - distance) * 0.5) * W;
    c.fillStyle = '#e8c887';
    c.fillRect(x(from), PROM - 74, x(to) - x(from), 74);
  };
  sand(beachFrom, beachTo);

  // skylines: a thing placed at time t passes Geoff's x at time t
  PLACES.forEach((place, i) => {
    const until = PLACES[i + 1]?.from ?? 60;
    const { draw, every, foot } = SKYLINES[place.name];
    for (let t = i ? place.from : -2, n = 0; t < until; t += every, n++) {
      const x = (0.25 + (distanceAt(t + every / 2) - distance) * 0.5) * W;
      if (x < -200 || x > W + 200) continue;
      c.save();
      c.translate(x, foot);
      draw[n % draw.length](c, n);
      c.restore();
    }
  });

  // railings and pavement, at the speed of the people
  const scroll = distance * W;
  line(c, `M0 ${PROM - 46}H${W}`, 8);
  c.fillStyle = INK;
  for (let x = -(scroll % 92); x < W; x += 92) c.fillRect(x, PROM - 46, 8, 46);
  c.fillStyle = '#3a2747';
  c.fillRect(0, PROM, W, H - PROM);
  c.fillStyle = INK;
  c.fillRect(0, PROM, W, 6);
  c.strokeStyle = '#6d5478';
  c.lineWidth = 3;
  c.beginPath();
  for (let x = -(scroll % 250); x < W + 120; x += 250) {
    c.moveTo(x, PROM + 8);
    c.lineTo(x - 60, H);
  }
  c.stroke();
}

/** the end of the run. @param roof screen y that Geoff's feet will rest on */
export function drawChipShop(c: Ctx, x: number, roof: number, foot: number) {
  c.save();
  c.translate(x, foot);
  const top = roof - foot;
  shape(c, `M-150 0V${top + 20}H150V0Z`, '#d77f6f', 6);
  shape(c, `M-170 ${top + 2}H170V${top + 30}H-170Z`, CREAM, 6);
  shape(c, `M-124 ${top + 46}H124V${top + 96}H-124Z`, CREAM, 5);
  words(c, 'CHIPS', 0, top + 90, 52, RED);
  shape(c, `M-112 0V${top + 116}H-20V0ZM24 ${top + 116}H112V-40H24Z`, '#f3d37a', 5, 2);
  c.restore();
}

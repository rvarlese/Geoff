// The printed-postcard way of drawing, shared by the characters (see art/still-frame.png).
// Shapes are SVG path strings, so they match the still frame point for point.

export const INK = '#1d1430';
export const CREAM = '#f6ead0';
export const RED = '#c94233';
export const YELLOW = '#f0b429';
export const SKIN = '#eca984';
export const ROSE = '#d9564a';

export type Ctx = CanvasRenderingContext2D;

const cache = new Map<string, Path2D>();
const path = (d: string) => {
  let made = cache.get(d);
  if (!made) cache.set(d, (made = new Path2D(d)));
  return made;
};

/** A printed shape: the colour plate sits a touch off the black plate. */
export function shape(c: Ctx, d: string, fill: string, width = 6, off = 3) {
  c.save();
  c.translate(off, off * 0.7);
  c.fillStyle = fill;
  c.fill(path(d));
  c.restore();
  if (width) line(c, d, width);
}

export function flat(c: Ctx, d: string, fill: string) {
  c.fillStyle = fill;
  c.fill(path(d));
}

export function line(c: Ctx, d: string, width = 4, colour = INK) {
  c.lineWidth = width;
  c.strokeStyle = colour;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke(path(d));
}

export const oval = (x: number, y: number, rx: number, ry = rx) =>
  `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;

/** a hand-lettered speech bubble with its tail pointing to (tx, ty) */
export function bubble(c: Ctx, x: number, y: number, w: number, h: number, tx: number, ty: number, text: string, size: number) {
  // drawn around (0, 0), and rounded, so that the path cache stays small
  const dx = Math.round(tx - x);
  const dy = Math.round(ty - y);
  c.save();
  c.translate(x, y);
  shape(
    c,
    `M${-w / 2} 0C${-w / 2} ${-h} ${w / 2} ${-h} ${w / 2} 0C${w / 2} ${h * 0.7} 16 ${h * 0.7} 4 ${h * 0.54}L${dx} ${dy}L-28 ${h * 0.5}C${-w / 2 + 10} ${h * 0.4} ${-w / 2} ${h * 0.2} ${-w / 2} 0Z`,
    CREAM,
    4,
  );
  c.font = `${size}px 'Caveat Brush', cursive`;
  c.textAlign = 'center';
  c.fillStyle = INK;
  c.fillText(text, 0, size * 0.33);
  c.restore();
}

/** fat outlined lettering */
export function words(c: Ctx, text: string, x: number, y: number, size: number, colour = CREAM, align: CanvasTextAlign = 'center') {
  c.font = `${size}px 'Luckiest Guy', system-ui, sans-serif`;
  c.textAlign = align;
  c.lineJoin = 'round';
  c.lineWidth = size / 5;
  c.strokeStyle = INK;
  c.strokeText(text, x, y);
  c.fillStyle = colour;
  c.fillText(text, x, y);
}

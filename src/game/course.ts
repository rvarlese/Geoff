// The 60-second course. `at` is the second at which a thing reaches Geoff; edit freely.
// Heights are in screen heights above the bottom. tests/course.test.ts checks the plan's rules.

export type TargetKind = 'stroller' | 'sunbather' | 'icecream' | 'muncher' | 'sausage' | 'umbrella' | 'mayor' | 'dad' | 'mum' | 'kid' | 'pram' | 'granny';

export type Item =
  | { type: 'chips'; at: number }
  | { type: 'target'; at: number; kind: TargetKind };

export const DURATION = 60;

export const PLACES = [
  { from: 0, name: 'Harbour' },
  { from: 8, name: 'Promenade' },
  { from: 22, name: 'Beach' },
  { from: 28, name: 'Pier' },
  { from: 44, name: 'Bandstand' },
  { from: 50, name: 'High Street' },
];

const chips = (at: number): Item => ({ type: 'chips', at });
const walk = (at: number): Item => ({ type: 'target', at, kind: 'stroller' });
const bathe = (at: number): Item => ({ type: 'target', at, kind: 'sunbather' });
const lick = (at: number): Item => ({ type: 'target', at, kind: 'icecream' });
// a stroller with a bag of chips, and a man with a sausage
const munch = (at: number): Item => ({ type: 'target', at, kind: 'muncher' });
const banger = (at: number): Item => ({ type: 'target', at, kind: 'sausage' });

// later targets: the man under an umbrella, and the Mayor, who appears once
const brolly = (at: number): Item => ({ type: 'target', at, kind: 'umbrella' });
const mayor = (at: number): Item => ({ type: 'target', at, kind: 'mayor' });

const pram = (at: number): Item => ({ type: 'target', at, kind: 'pram' });
const granny = (at: number): Item => ({ type: 'target', at, kind: 'granny' });
// three in a row, close enough for one big shower to catch them all
// a child on their own, with an ice cream
const kid = (at: number): Item => ({ type: 'target', at, kind: 'kid' });
const family = (at: number): Item[] =>
  (['dad', 'kid', 'mum'] as const).map((kind, i) => ({ type: 'target', at: at + (i - 1) * 0.45, kind }));

export const COURSE: Item[] = [
  // Harbour: open sky, easy still targets
  bathe(3.5), lick(5.5), bathe(7),
  // Promenade: strollers, first chips, a family and a pram
  chips(8.8), walk(10), granny(11.5), ...family(13.6), chips(16.8), walk(17.6), pram(19.3), munch(21),
  // Beach: lots of sunbathers
  bathe(22.8), chips(23.8), kid(24.6), banger(25.8), bathe(27),
  // Pier
  brolly(28.8), granny(30), chips(31.4), walk(33), walk(34.4), pram(36), chips(38), kid(39.6), walk(41.2),
  brolly(43.6),
  // Bandstand: dense crowd
  lick(44.8), chips(45.8), banger(46.4), munch(47.3), ...family(48.9),
  // High Street: fastest, then home
  walk(50.6), granny(51.8), chips(52.9), pram(54), mayor(55.4), bathe(56.4), kid(57.3), banger(58.4),
];

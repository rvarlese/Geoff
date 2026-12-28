// The 60-second course. `at` is the second at which a thing reaches Geoff; edit freely.
// Heights are in screen heights above the bottom. tests/course.test.ts checks the plan's rules.

export type TargetKind = 'stroller' | 'sunbather' | 'icecream' | 'muncher' | 'sausage' | 'umbrella' | 'mayor';

export type Item =
  | { type: 'lamppost'; at: number; top: number }
  | { type: 'bunting'; at: number }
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

const lamp = (at: number, top: number): Item => ({ type: 'lamppost', at, top });
const bunting = (at: number): Item => ({ type: 'bunting', at });
const chips = (at: number): Item => ({ type: 'chips', at });
const walk = (at: number): Item => ({ type: 'target', at, kind: 'stroller' });
const bathe = (at: number): Item => ({ type: 'target', at, kind: 'sunbather' });
const lick = (at: number): Item => ({ type: 'target', at, kind: 'icecream' });
// a stroller with a bag of chips, and a man with a sausage. Keep food well before any lamppost.
const munch = (at: number): Item => ({ type: 'target', at, kind: 'muncher' });
const banger = (at: number): Item => ({ type: 'target', at, kind: 'sausage' });

// later targets: the man under an umbrella, and the Mayor, who appears once
const brolly = (at: number): Item => ({ type: 'target', at, kind: 'umbrella' });
const mayor = (at: number): Item => ({ type: 'target', at, kind: 'mayor' });

export const COURSE: Item[] = [
  // Harbour: open sky, easy still targets
  bathe(3.5), lick(5.5), bathe(7),
  // Promenade: first lampposts, strollers, first chips
  chips(8.8), walk(10), lamp(11.5, 0.32), walk(13.2), lamp(15, 0.36), chips(16.8), walk(17.6),
  lamp(19.5, 0.38), munch(21),
  // Beach: rest your arms
  bathe(22.8), chips(23.8), bathe(24.6), banger(25.8), bathe(27),
  // Pier: lampposts and bunting mixed
  brolly(28.8), lamp(30, 0.36), chips(31.4), bunting(33), walk(34.4), lamp(36, 0.4), chips(38),
  bunting(39.8), walk(41.2), lamp(42.6, 0.37), brolly(43.6),
  // Bandstand: breather, dense crowd
  lick(44.8), chips(45.8), banger(46.4), munch(47.3), lick(48.3), walk(49.2),
  // High Street: fastest, then home
  walk(50.4), lamp(51.6, 0.36), chips(52.9), bunting(54.2), mayor(55.4), bathe(56.2), lamp(57.2, 0.4),
  banger(58.4),
];

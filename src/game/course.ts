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

// Room to breathe: after each bag of chips there are at least 3 seconds to climb before anyone arrives.
export const COURSE: Item[] = [
  // Harbour: open sky, easy still targets
  bathe(3.5), lick(6),
  // Promenade: chips, then time to climb for a family
  chips(8.8), ...family(13), chips(16.5), pram(20),
  // Beach and pier
  chips(24), kid(27.5), bathe(29), chips(31.5), brolly(35), granny(37),
  // Bandstand
  chips(39.5), banger(43), ...family(45.5),
  // High Street: home
  chips(47.5), munch(51), chips(53), mayor(56.5), walk(58.5),
];

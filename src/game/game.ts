// Rules and physics at a fixed 60 steps a second. Knows nothing about the camera or the screen.
// x is in screen widths, y in screen heights above the bottom, on a 16:9 stage.
import type { InputEvent } from '../input';
import { COURSE, DURATION, PLACES, type Item, type TargetKind } from './course';
import { Flight, FLIGHT, STEP } from './flight';

export const RULES = {
  tank: 5,
  chipsFill: 2,
  wobble: 0.6,
  immune: 1.5,
  /** hits are this much wider than the target */
  generous: 1.3,
  /** no one is narrower than this, so there is about a third of a second to lift a leg */
  minHalf: 0.042,
  /** a person's food is taken by passing this low, this close to their hand */
  snatchY: 0.28,
  snatchHalf: 0.035,
  snatchPoints: 150,
  snatchFill: 1,
  /** for doing both to the same person */
  bothBonus: 100,
  /** the umbrella man lowers it this long before Geoff reaches him, for this long */
  brollyDown: 1.3,
  brollyShut: 2.1,
  brollyTop: 0.29,
  /** seconds of warning before the moment to let go, and between beeps */
  warn: 1.5,
  /** release heights at which a hit scores x2 and x3 */
  middle: 0.45,
  high: 0.68,
  comboStep: 0.1,
  comboMax: 0.5,
  landing: 3.5,
  buntingBottom: 0.68,
  buntingHalf: 0.07,
  chipY: 0.25,
  roof: 0.34,
};

interface Target {
  half: number;
  height: number;
  speed: number;
  points: number;
  says: string;
  /** something to steal, `dx` from their feet, and what they say about it */
  food?: { dx: number; says: string };
}

export const TARGETS: Record<TargetKind, Target> = {
  stroller: { half: 0.022, height: 0.2, speed: -0.03, points: 100, says: 'Oi!' },
  sunbather: { half: 0.055, height: 0.14, speed: 0, points: 50, says: 'Well, I never!' },
  icecream: { half: 0.022, height: 0.2, speed: 0, points: 150, says: 'My best hat!', food: { dx: -0.038, says: 'My ice cream!' } },
  muncher: { half: 0.022, height: 0.2, speed: -0.03, points: 100, says: 'Oi!', food: { dx: -0.042, says: 'Me chips!' } },
  sausage: { half: 0.022, height: 0.2, speed: 0, points: 150, says: 'Blimey!', food: { dx: -0.042, says: "That's my sausage!" } },
  umbrella: { half: 0.022, height: 0.2, speed: 0, points: 250, says: 'How very dare you!' },
  mayor: { half: 0.045, height: 0.25, speed: 0, points: 1000, says: 'Outrageous!' },
};
export const CONE = { dx: -0.038, half: 0.011, points: 300 };

const RANKS: [number, string][] = [
  [7000, 'Scourge of the Seaside'],
  [4000, 'Menace of the Prom'],
  [2000, 'Terror of the Pier'],
  [500, 'Harbour Nuisance'],
  [0, 'Harmless Pigeon'],
];

const cry = (who: TargetKind) =>
  who === 'sunbather' || who === 'mayor' ? 'hmph' : who === 'icecream' ? 'gasp' : 'oi';

/** Whether the umbrella man due at `item.at` can be hit at time t. */
export function brollyIsDown(item: Item, t: number) {
  const since = t - (item.at - RULES.brollyDown);
  return since >= 0 && since <= RULES.brollyShut;
}

const sheltered = (item: Item, t: number) =>
  item.type === 'target' && item.kind === 'umbrella' && !brollyIsDown(item, t);

/** How far the town has scrolled after t seconds: 0.22 W/s rising to 0.28. */
export function distanceAt(t: number) {
  return FLIGHT.scroll * t + 0.0005 * t * t;
}

export const fallTime = (y: number) => Math.sqrt((2 * Math.max(0, y - FLIGHT.ground)) / FLIGHT.pooGravity);

export interface Thing {
  item: Item;
  /** target hit, or chips eaten */
  done: boolean;
  hitAt?: number;
  /** the hit was on the cornet */
  cone?: boolean;
  /** their food has been taken */
  robbedAt?: number;
  /** a poo bounced off their umbrella */
  blockedAt?: number;
  /** the last warning beep given, 3 then 2 then 1 then 0 */
  beeped?: number;
}

export interface Drop {
  y: number;
  vy: number;
  /** when it will reach the ground */
  landAt: number;
  multiplier: number;
}

/** Something to be heard. `length` is how long a falling poo whistles. */
export interface Noise {
  name: 'flap' | 'drop' | 'splat' | 'oi' | 'hmph' | 'gasp' | 'bonk' | 'chips' | 'parp' | 'squawk' | 'tick' | 'now' | 'snatch';
  length?: number;
  /** 3, 2, 1 for a warning beep */
  count?: number;
}

/** A splat, a caption over a person, a shout that stays with Geoff, or a puff of feathers. */
export interface Effect {
  kind: 'splat' | 'caption' | 'shout' | 'feathers';
  born: number;
  /** position in the town, so that it scrolls with it */
  world: number;
  y: number;
  text?: string;
  /** the kind of person it happened to */
  on?: TargetKind;
}

export class Game {
  time = 0;
  state: 'flying' | 'landing' | 'done' = 'flying';
  flight = new Flight();
  things: Thing[];
  drops: Drop[] = [];
  effects: Effect[] = [];
  tank = RULES.tank;
  score = 0;
  hits = 0;
  streak = 0;
  bestStreak = 0;
  bonks = 0;
  steals = 0;
  /** what Geoff has just pinched, so that it can be seen in his beak */
  loot: { kind: TargetKind; at: number } | null = null;
  pooedAt = -Infinity;
  /** waiting to be played; whoever plays them empties it */
  noises: Noise[] = [];
  wobbleUntil = 0;
  immuneUntil = 0;
  /** the player is out of sight: hold Geoff level and let nothing hit him */
  autopilot = false;
  /** seconds between the player moving and the game hearing of it; 0 for the keyboard */
  lag = 0;
  private landingFrom = 0;

  constructor(course: Item[] = COURSE) {
    this.things = course.map((item) => ({ item, done: false }));
  }

  get distance() {
    if (this.state === 'flying') return distanceAt(this.time);
    // ease the town to a stop as Geoff comes in to land
    const s = Math.min(1, (this.time - DURATION) / RULES.landing);
    const speed = FLIGHT.scroll + 0.001 * DURATION;
    return distanceAt(DURATION) + speed * RULES.landing * (s - (s * s) / 2);
  }

  /** where the chip shop stands: under Geoff when the town stops */
  get chipShop() {
    return distanceAt(DURATION) + ((FLIGHT.scroll + 0.001 * DURATION) * RULES.landing) / 2;
  }

  get place() {
    return [...PLACES].reverse().find((p) => this.time >= p.from)!.name;
  }

  get rank() {
    return RANKS.find(([min]) => this.score >= min)![1];
  }

  get wobbling() {
    return this.time < this.wobbleUntil;
  }

  /** Screen x of something at this place in the town. */
  screenX(world: number, distance = this.distance) {
    return FLIGHT.x + world - distance;
  }

  /** Screen x of a course item at time t (strollers walk). */
  itemX(item: Item, t = this.time) {
    const walked = item.type === 'target' ? TARGETS[item.kind].speed * (t - item.at) : 0;
    const distance = t === this.time ? this.distance : distanceAt(t);
    return this.screenX(distanceAt(item.at) + walked, distance);
  }

  apply(e: InputEvent) {
    if (this.state !== 'flying') return;
    if (e.type === 'sink') return this.flight.apply(e);
    if (this.wobbling) return;
    if (e.type === 'flap') {
      this.noises.push({ name: 'flap' });
      return this.flight.apply(e);
    }
    if (this.tank === 0) {
      this.effect('shout', this.distance, this.flight.y - 0.08, '*parp*');
      this.noises.push({ name: 'parp' });
      return;
    }
    this.tank--;
    this.pooedAt = this.time;
    this.noises.push({ name: 'drop', length: fallTime(this.flight.y) });
    const y = this.flight.y;
    const multiplier = y >= RULES.high ? 3 : y >= RULES.middle ? 2 : 1;
    this.drops.push({ y, vy: 0, landAt: this.time + fallTime(y), multiplier });
  }

  /** Where the marker goes, and whether a poo dropped now would hit someone. */
  aim() {
    const lands = this.time + this.lag + fallTime(this.flight.y);
    const x = this.screenX(distanceAt(lands), this.distance);
    const onTarget = this.tank > 0 && !!this.victim(FLIGHT.x, lands);
    return { x, onTarget };
  }

  /** How close the moment to let go is, for the next person coming into range. */
  countdown() {
    if (this.state !== 'flying' || this.tank === 0 || this.autopilot) return null;
    const land = this.time + this.lag + fallTime(this.flight.y);
    let next: { thing: Thing; eta: number; now: boolean } | null = null;
    for (const thing of this.things) {
      const { item } = thing;
      if (thing.done || item.type !== 'target') continue;
      const half = this.hitHalf(item.kind);
      // how far past the landing spot they will be, and how fast that closes
      const ahead = this.itemX(item, land) - FLIGHT.x;
      const closing = FLIGHT.scroll + 0.001 * land - TARGETS[item.kind].speed;
      const eta = Math.max(0, (ahead - half) / closing);
      if (ahead < -half || eta > RULES.warn || sheltered(item, land + eta)) continue;
      if (!next || eta < next.eta) next = { thing, eta, now: eta === 0 };
    }
    return next;
  }

  private hitHalf(kind: TargetKind) {
    return Math.max(RULES.minHalf, TARGETS[kind].half * RULES.generous);
  }

  private warn() {
    const next = this.countdown();
    if (!next) return;
    const count = next.now ? 0 : Math.ceil(next.eta / (RULES.warn / 3));
    // once each, even if a change of height moves the moment back
    if (count >= (next.thing.beeped ?? 4)) return;
    next.thing.beeped = count;
    this.noises.push(count ? { name: 'tick', count } : { name: 'now' });
  }

  step(dt = STEP) {
    if (this.state === 'done') return;
    this.time += dt;
    this.effects = this.effects.filter((e) => this.time - e.born < (e.kind === 'splat' ? 8 : 1.2));

    if (this.state === 'flying' && this.time >= DURATION) {
      this.state = 'landing';
      this.landingFrom = this.flight.y;
      this.flight.sinking = false;
      this.noises.push({ name: 'squawk' });
    }
    if (this.state === 'landing') {
      const s = Math.min(1, (this.time - DURATION) / RULES.landing);
      this.flight.y = this.landingFrom + (RULES.roof - this.landingFrom) * s * s * (3 - 2 * s);
      this.flight.vy = 0;
      if (s === 1) this.state = 'done';
    } else {
      this.flight.step(dt);
      if (this.autopilot) {
        this.flight.y -= this.flight.vy * dt;
        this.flight.vy = 0;
      }
    }

    this.fall(dt);
    if (this.state === 'flying') {
      this.collide();
      this.warn();
    }
    if (this.autopilot) this.immuneUntil = Math.max(this.immuneUntil, this.time + 0.5);
  }

  private effect(kind: Effect['kind'], world: number, y: number, text?: string, on?: TargetKind) {
    this.effects.push({ kind, born: this.time, world, y, text, on });
  }

  /** The person a poo at screen x would hit, judged where they will be when it lands. */
  private victim(x: number, landAt: number) {
    for (const thing of this.things) {
      const { item } = thing;
      if (thing.done || item.type !== 'target' || sheltered(item, landAt)) continue;
      const spec = TARGETS[item.kind];
      const at = this.itemX(item, landAt);
      if (item.kind === 'icecream' && thing.robbedAt === undefined && Math.abs(x - (at + CONE.dx)) <= CONE.half * RULES.generous)
        return { thing, spec, cone: true };
      if (Math.abs(x - at) <= this.hitHalf(item.kind)) return { thing, spec, cone: false };
    }
    return null;
  }

  private fall(dt: number) {
    this.drops = this.drops.filter((drop) => {
      drop.vy -= FLIGHT.pooGravity * dt;
      drop.y += drop.vy * dt;
      if (drop.y <= RULES.brollyTop && this.blocked()) return false;
      const found = this.victim(FLIGHT.x, drop.landAt);
      if (found && drop.y <= found.spec.height) {
        found.thing.done = true;
        found.thing.hitAt = this.time;
        found.thing.cone = found.cone;
        const who = (found.thing.item as { kind: TargetKind }).kind;
        this.hits++;
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const combo = 1 + Math.min(RULES.comboMax, RULES.comboStep * (this.streak - 1));
        const base = found.cone ? CONE.points : found.spec.points;
        const points = Math.round(base * drop.multiplier * combo);
        this.score += points;
        const world = this.distance;
        this.noises.push({ name: 'splat' }, { name: cry(who) });
        this.effect('splat', world, found.spec.height, undefined, who);
        this.effect('caption', world, found.spec.height + 0.07, `${found.cone ? 'Not the flake!' : found.spec.says}  +${points}`, who);
        if (found.thing.robbedAt !== undefined) this.bonus(world, found.spec.height);
        return false;
      }
      if (drop.y > FLIGHT.ground) return true;
      this.streak = 0;
      this.effect('splat', this.distance, FLIGHT.ground);
      this.noises.push({ name: 'splat' });
      return false;
    });
  }

  /** A poo arriving on an open umbrella. */
  private blocked() {
    const thing = this.things.find(
      ({ item, done }) =>
        !done && sheltered(item, this.time) && Math.abs(this.itemX(item) - FLIGHT.x) <= this.hitHalf('umbrella'),
    );
    if (!thing) return false;
    thing.blockedAt = this.time;
    this.streak = 0;
    this.noises.push({ name: 'splat' }, { name: 'hmph' });
    return true;
  }

  private snatch(thing: Thing, kind: TargetKind) {
    const { food, height } = TARGETS[kind];
    if (!food || thing.robbedAt !== undefined || this.wobbling || this.autopilot) return;
    if (this.flight.y > RULES.snatchY) return;
    if (Math.abs(this.itemX(thing.item) + food.dx - FLIGHT.x) > RULES.snatchHalf) return;
    thing.robbedAt = this.time;
    this.steals++;
    this.loot = { kind, at: this.time };
    this.tank = Math.min(RULES.tank, this.tank + RULES.snatchFill);
    this.score += RULES.snatchPoints;
    this.noises.push({ name: 'snatch' }, { name: cry(kind) });
    this.effect('caption', this.distance, height + 0.07, `${food.says}  +${RULES.snatchPoints}`, kind);
    if (thing.done) this.bonus(this.distance, height);
  }

  private bonus(world: number, height: number) {
    this.score += RULES.bothBonus;
    this.effect('shout', world, height + 0.2, `Double trouble! +${RULES.bothBonus}`);
  }

  private collide() {
    const y = this.flight.y;
    for (const thing of this.things) {
      const { item } = thing;
      if (item.type === 'target') {
        this.snatch(thing, item.kind);
        continue;
      }
      if (thing.done) continue;
      const dx = Math.abs(this.itemX(item) - FLIGHT.x);
      if (item.type === 'chips') {
        if (dx < 0.035 && Math.abs(y - RULES.chipY) < 0.075) {
          thing.done = true;
          this.tank = Math.min(RULES.tank, this.tank + RULES.chipsFill);
          this.effect('shout', this.distance, y + 0.09, 'Chips!');
          this.noises.push({ name: 'chips' });
        }
        continue;
      }
      // collision shapes are smaller than the drawings
      const hit =
        item.type === 'lamppost'
          ? dx < 0.022 && y - 0.028 < item.top
          : dx < RULES.buntingHalf && y + 0.028 > RULES.buntingBottom;
      if (hit && this.time >= this.immuneUntil) {
        this.bonks++;
        this.streak = 0;
        this.wobbleUntil = this.time + RULES.wobble;
        this.immuneUntil = this.time + RULES.immune;
        this.flight.vy = 0;
        this.effect('feathers', this.distance, y);
        this.effect('shout', this.distance, y + 0.09, 'BONK');
        this.noises.push({ name: 'bonk' }, { name: 'squawk' });
      }
    }
  }
}

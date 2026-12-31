// Rules and physics at a fixed 60 steps a second. Knows nothing about the camera or the screen.
// x is in screen widths, y in screen heights above the bottom, on a 16:9 stage.
import type { InputEvent } from '../input';
import { COURSE, DURATION, PLACES, type Item, type TargetKind } from './course';
import { Flight, FLIGHT, STEP } from './flight';

export const RULES = {
  tank: 5,
  chipsFill: 2,
  /**
   * Half the width of the splat zone, from the lowest Geoff flies to `zoneFull`. Anyone whose body
   * is touching the zone when the poo lands is hit, so what is drawn is the whole rule.
   */
  zoneLow: 0.03,
  zoneHigh: 0.11,
  zoneFull: 0.85,
  /** how close the middle of the zone must be to the cornet for its bonus */
  coneHalf: 0.016,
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
  /** while a reminder is up the game runs at this pace, easing back to full from `hintEase` */
  hintPace: 0.6,
  hintEase: 1.1,
  /** seconds of game time that a reminder stays on screen */
  hintFor: 1.7,
  /** release heights at which a hit scores x2 and x3 */
  middle: 0.45,
  high: 0.68,
  /** for each extra person caught by the same splat */
  extraBonus: 100,
  comboStep: 0.1,
  comboMax: 0.5,
  landing: 3.5,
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
  stroller: { half: 0.032, height: 0.2, speed: -0.03, points: 100, says: 'Oi!' },
  sunbather: { half: 0.055, height: 0.14, speed: 0, points: 50, says: 'Well, I never!' },
  icecream: { half: 0.03, height: 0.2, speed: 0, points: 150, says: 'My best hat!', food: { dx: -0.038, says: 'My ice cream!' } },
  muncher: { half: 0.032, height: 0.2, speed: -0.03, points: 100, says: 'Oi!', food: { dx: -0.042, says: 'Me chips!' } },
  sausage: { half: 0.032, height: 0.2, speed: 0, points: 150, says: 'Blimey!', food: { dx: -0.042, says: "That's my sausage!" } },
  umbrella: { half: 0.032, height: 0.2, speed: 0, points: 250, says: 'How very dare you!' },
  mayor: { half: 0.045, height: 0.25, speed: 0, points: 1000, says: 'Outrageous!' },
  dad: { half: 0.032, height: 0.2, speed: 0, points: 100, says: 'Steady on!' },
  mum: { half: 0.028, height: 0.19, speed: 0, points: 100, says: 'My perm!' },
  kid: { half: 0.02, height: 0.13, speed: 0, points: 75, says: 'Waaah!', food: { dx: -0.029, says: 'Waaah! My ice cream!' } },
  pram: { half: 0.06, height: 0.18, speed: -0.015, points: 150, says: 'Not the pram!' },
  granny: { half: 0.03, height: 0.18, speed: -0.012, points: 125, says: 'You little devil!' },
};
export const CONE = { dx: -0.038, points: 300 };

const RANKS: [number, string][] = [
  [7000, 'Scourge of the Seaside'],
  [4000, 'Menace of the Prom'],
  [2000, 'Terror of the Pier'],
  [500, 'Harbour Nuisance'],
  [0, 'Harmless Pigeon'],
];

const cry = (who: TargetKind) =>
  who === 'kid'
    ? 'cry'
    : who === 'sunbather' || who === 'mayor' || who === 'dad'
    ? 'hmph'
    : who === 'icecream' || who === 'mum' || who === 'pram'
      ? 'gasp'
      : 'oi';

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
  /** when a child first spotted Geoff and giggled */
  giggledAt?: number;
  /** Geoff has spotted it */
  seen?: boolean;
  /** it has gone by and been counted as hit, taken or missed */
  passed?: boolean;
  /** the last warning beep given, 3 then 2 then 1 then 0 */
  beeped?: number;
}

/** 1 low, 2 middle, 3 high: the points multiplier, and how many blobs fall. */
export const tier = (y: number) => (y >= RULES.high ? 3 : y >= RULES.middle ? 2 : 1);

/** Half the width of the splat zone for a poo let go at this height. It widens smoothly. */
export function zoneHalf(y: number) {
  const up = Math.min(1, Math.max(0, (y - FLIGHT.floor) / (RULES.zoneFull - FLIGHT.floor)));
  return RULES.zoneLow + (RULES.zoneHigh - RULES.zoneLow) * up;
}

export interface Drop {
  /** where it was let go */
  from: number;
  /** it has already met whatever umbrellas are up */
  checked?: boolean;
  y: number;
  vy: number;
  /** when it will reach the ground */
  landAt: number;
  multiplier: number;
}

/** Something to be heard. `length` is how long a falling poo whistles. */
export interface Noise {
  name: 'flap' | 'drop' | 'splat' | 'oi' | 'hmph' | 'gasp' | 'chips' | 'parp' | 'squawk' | 'tick' | 'now' | 'snatch' | 'brawk' | 'giggle' | 'cry';
  length?: number;
  /** 3, 2, 1 for a warning beep */
  count?: number;
}

/** A splat, a caption over a person, or a shout that stays with Geoff. */
export interface Effect {
  kind: 'splat' | 'caption' | 'shout';
  born: number;
  /** position in the town, so that it scrolls with it */
  world: number;
  y: number;
  text?: string;
  /** for a miss, half the width of the zone it covered */
  half?: number;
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
  steals = 0;
  /** what Geoff has just pinched, so that it can be seen in his beak */
  loot: { kind: TargetKind; at: number } | null = null;
  pooedAt = -Infinity;
  /** the reminder on screen, if any */
  hint: { text: string; at: number } | null = null;
  private hinted = { poo: false, swoop: false };
  private missed = { people: 0, chips: 0 };
  /** waiting to be played; whoever plays them empties it */
  noises: Noise[] = [];
  /** the player is out of sight: hold Geoff level and let him take nothing */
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
    this.drops.push({ from: y, y, vy: 0, landAt: this.time + fallTime(y), multiplier: tier(y) });
  }

  /** The zone on the pavement: where a poo dropped now would land, and who would be caught. */
  aim() {
    const lands = this.time + this.lag * this.pace + fallTime(this.flight.y);
    const x = this.screenX(distanceAt(lands), this.distance);
    const half = zoneHalf(this.flight.y);
    const covered = this.covered();
    const inside = this.tank > 0 ? this.victims(FLIGHT.x, lands, half).map((v) => v.thing).filter((t) => !covered.has(t)) : [];
    return { x, half, inside };
  }

  /** those a falling poo is already going to catch, who need no more shouting about */
  private covered() {
    return new Set(this.drops.flatMap((d) => this.victims(FLIGHT.x, d.landAt, zoneHalf(d.from)).map((v) => v.thing)));
  }

  /** How close the moment to let go is, for the next person coming into range. */
  countdown() {
    if (this.state !== 'flying' || this.tank === 0 || this.autopilot) return null;
    const land = this.time + this.lag * this.pace + fallTime(this.flight.y);
    let next: { thing: Thing; eta: number; now: boolean } | null = null;
    const covered = this.covered();
    for (const thing of this.things) {
      const { item } = thing;
      if (thing.done || item.type !== 'target' || covered.has(thing)) continue;
      const half = this.reach(item.kind, zoneHalf(this.flight.y));
      // how far past the landing spot they will be, and how fast that closes
      const ahead = this.itemX(item, land) - FLIGHT.x;
      const closing = FLIGHT.scroll + 0.001 * land - TARGETS[item.kind].speed;
      const eta = Math.max(0, (ahead - half) / closing);
      if (ahead < -half || eta > RULES.warn || sheltered(item, land + eta)) continue;
      if (!next || eta < next.eta) next = { thing, eta, now: eta === 0 };
    }
    return next;
  }

  /** how far from the middle of the zone this person can stand and still be touching it */
  private reach(kind: TargetKind, zone: number) {
    return zone + TARGETS[kind].half;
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

  /** 1 normally; slower while there is a reminder to read */
  get pace() {
    const age = this.hint ? this.time - this.hint.at : Infinity;
    const back = Math.min(1, Math.max(0, (age - RULES.hintEase) / (RULES.hintFor - RULES.hintEase)));
    return RULES.hintPace + (1 - RULES.hintPace) * back;
  }

  step(dt = STEP) {
    if (this.state === 'done') return;
    dt *= this.pace;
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
      this.chatter();
    }
  }

  /**
   * Geoff squawks at the sight of chips, children giggle at the sight of him, and the player is
   * reminded what to do: the first time, and again after misses.
   */
  private chatter() {
    this.remind();
    for (const thing of this.things) {
      const { item } = thing;
      if (item.type !== 'target' || item.kind !== 'kid' || thing.done || thing.robbedAt !== undefined) continue;
      if (thing.giggledAt !== undefined || this.itemX(item) > 0.75) continue;
      thing.giggledAt = this.time;
      this.noises.push({ name: 'giggle' });
    }
  }

  private remind() {
    if (this.autopilot) return;
    for (const thing of this.things) {
      const { item } = thing;
      const x = this.itemX(item);
      const chips = item.type === 'chips';
      if (!thing.seen && x < 0.9) {
        thing.seen = true;
        if (chips) {
          this.brawk();
          if (this.tank === 0) this.say('Empty! Swoop for the chips');
          else if (!this.hinted.swoop || this.missed.chips >= 1) this.say('Arms down to swoop for chips!');
          this.hinted.swoop = true;
          this.missed.chips = 0;
        } else if (this.tank > 0 && (!this.hinted.poo || this.missed.people >= 2)) {
          this.say('Lift a leg on NOW!');
          this.hinted.poo = true;
          this.missed.people = 0;
        }
      }
      // gone past him: was it a miss?
      if (!thing.passed && x < FLIGHT.x - 0.12) {
        thing.passed = true;
        const got = thing.done || thing.robbedAt !== undefined;
        if (chips) this.missed.chips = got ? 0 : this.missed.chips + 1;
        else this.missed.people = got ? 0 : this.missed.people + 1;
      }
    }
  }

  private say(text: string) {
    this.hint = { text, at: this.time };
  }

  private brawk() {
    this.effect('shout', this.distance, this.flight.y + 0.1, 'BRAWKK!');
    this.noises.push({ name: 'brawk' });
  }

  private effect(kind: Effect['kind'], world: number, y: number, text?: string, on?: TargetKind) {
    this.effects.push({ kind, born: this.time, world, y, text, on });
  }

  /** Everyone a splat at screen x would catch, judged where they will be when it lands. */
  private victims(x: number, landAt: number, zone: number) {
    return this.things.flatMap((thing) => {
      const { item } = thing;
      if (thing.done || item.type !== 'target' || sheltered(item, landAt)) return [];
      const spec = TARGETS[item.kind];
      const at = this.itemX(item, landAt);
      // the cornet is a small bonus target of its own
      const cone = item.kind === 'icecream' && thing.robbedAt === undefined && Math.abs(x - (at + CONE.dx)) <= RULES.coneHalf;
      return cone || Math.abs(x - at) <= this.reach(item.kind, zone)
        ? [{ thing, spec, kind: item.kind, cone }]
        : [];
    });
  }

  private fall(dt: number) {
    this.drops = this.drops.filter((drop) => {
      drop.vy -= FLIGHT.pooGravity * dt;
      drop.y += drop.vy * dt;
      const half = zoneHalf(drop.from);
      if (!drop.checked && drop.y <= RULES.brollyTop) {
        drop.checked = true;
        // what an umbrella takes, the rest of a shower can still get past
        if (this.blocked(half) && !this.victims(FLIGHT.x, drop.landAt, half).length) return false;
      }
      const found = this.victims(FLIGHT.x, drop.landAt, half);
      if (found.length && drop.y <= Math.max(...found.map((f) => f.spec.height))) {
        this.splatter(found, drop.multiplier);
        return false;
      }
      if (drop.y > FLIGHT.ground) return true;
      this.streak = 0;
      this.effects.push({ kind: 'splat', born: this.time, world: this.distance, y: FLIGHT.ground, half });
      this.noises.push({ name: 'splat' });
      return false;
    });
  }

  private splatter(found: ReturnType<Game['victims']>, multiplier: number) {
    this.streak++;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    const combo = 1 + Math.min(RULES.comboMax, RULES.comboStep * (this.streak - 1));
    this.noises.push({ name: 'splat' });
    let top = 0;
    for (const { thing, spec, kind, cone } of found) {
      thing.done = true;
      thing.hitAt = this.time;
      thing.cone = cone;
      this.hits++;
      const points = Math.round((cone ? CONE.points : spec.points) * multiplier * combo);
      this.score += points;
      // where they stand, so that each person's points rise above their own head
      const world = this.distance + this.itemX(thing.item) - FLIGHT.x;
      this.noises.push({ name: cry(kind) });
      this.effects.push({ kind: 'splat', born: this.time, world, y: spec.height, on: kind });
      this.effect('caption', world, spec.height + 0.07, `${cone ? 'Not the flake!' : spec.says}  +${points}`, kind);
      if (thing.robbedAt !== undefined) this.bonus(world, spec.height);
      top = Math.max(top, spec.height);
    }
    if (found.length > 1) {
      const extra = RULES.extraBonus * (found.length - 1);
      this.score += extra;
      this.effect('shout', this.distance, top + 0.24, `${found.length} at once! +${extra}`);
    }
  }

  /** A poo arriving on open umbrellas. */
  private blocked(zone: number) {
    let any = false;
    for (const thing of this.things) {
      const { item, done } = thing;
      if (done || !sheltered(item, this.time) || Math.abs(this.itemX(item) - FLIGHT.x) > this.reach('umbrella', zone))
        continue;
      thing.blockedAt = this.time;
      any = true;
    }
    if (any) {
      this.streak = 0;
      this.noises.push({ name: 'splat' }, { name: 'hmph' });
    }
    return any;
  }

  private snatch(thing: Thing, kind: TargetKind) {
    const { food, height } = TARGETS[kind];
    if (!food || thing.robbedAt !== undefined || this.autopilot) return;
    if (this.flight.y > RULES.snatchY) return;
    if (Math.abs(this.itemX(thing.item) + food.dx - FLIGHT.x) > RULES.snatchHalf) return;
    thing.robbedAt = this.time;
    this.steals++;
    this.loot = { kind, at: this.time };
    this.brawk();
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

  /** chips in the air, and food in people's hands */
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
      if (dx < 0.035 && Math.abs(y - RULES.chipY) < 0.075) {
        thing.done = true;
        this.tank = Math.min(RULES.tank, this.tank + RULES.chipsFill);
        this.effect('shout', this.distance, y + 0.09, 'Chips!');
        this.brawk();
        this.noises.push({ name: 'chips' });
      }
    }
  }
}

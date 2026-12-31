// The M1 test flight: a dot that flaps, glides, sinks and drops dots. Fixed 60 steps a second.
// Heights are in screen heights (H) above the bottom; x is in screen widths (W).
import type { InputEvent } from '../input';

export const STEP = 1 / 60;

export const FLIGHT = {
  gravity: 0.9,
  flapSpeed: 0.55,
  glideSink: 0.05,
  armsDownSink: 0.45,
  swoopKick: 0.25,
  floor: 0.2,
  ceiling: 0.95,
  softEdge: 0.06,
  scroll: 0.22,
  x: 0.25,
  pooGravity: 1.6,
  ground: 0.05,
};

export interface Poo {
  x: number;
  y: number;
  vy: number;
  landed: boolean;
}

export class Flight {
  y = 0.55;
  vy = 0;
  sinking = false;
  distance = 0;
  poos: Poo[] = [];

  apply(e: InputEvent) {
    if (e.type === 'flap') this.vy = FLIGHT.flapSpeed * e.strength;
    else if (e.type === 'sink') {
      // a swoop starts at once: dropping the arms looks like a flap until they stay down
      if (e.on && !this.sinking) this.vy = Math.min(this.vy, -FLIGHT.swoopKick);
      this.sinking = e.on;
    }
    else this.poos.push({ x: FLIGHT.x, y: this.y, vy: 0, landed: false });
  }

  step(dt = STEP) {
    const maxSink = this.sinking ? FLIGHT.armsDownSink : FLIGHT.glideSink;
    this.vy = Math.max(-maxSink, this.vy - FLIGHT.gravity * dt);

    // soft limits: slow down on the way into either edge
    const room = this.vy < 0 ? this.y - FLIGHT.floor : FLIGHT.ceiling - this.y;
    this.y += this.vy * dt * Math.min(1, Math.max(0, room / FLIGHT.softEdge));
    this.distance += FLIGHT.scroll * dt;

    for (const p of this.poos) {
      if (p.landed) {
        p.x -= FLIGHT.scroll * dt;
        continue;
      }
      // it keeps Geoff's forward speed, so on screen it falls straight down
      p.vy -= FLIGHT.pooGravity * dt;
      p.y += p.vy * dt;
      if (p.y <= FLIGHT.ground) {
        p.y = FLIGHT.ground;
        p.landed = true;
      }
    }
    this.poos = this.poos.filter((p) => p.x > -0.05);
  }
}

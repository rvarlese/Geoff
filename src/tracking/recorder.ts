// Movement recordings: JSON lines, one meta record then one record per camera frame.
import type { PoseFrame } from './landmarks';

export interface Take {
  id: string;
  label: string;
  seconds: number;
  /** How many detections the M1 replay tests should find. null = not checked. */
  flaps: number | null;
  poos: number | null;
}

/** The seven recordings in PLAN.md section 6. */
export const TAKES: Take[] = [
  { id: 'flaps', label: '10 flaps', seconds: 25, flaps: 10, poos: 0 },
  { id: 'lifts', label: '10 leg lifts, 5 each side, arms still', seconds: 30, flaps: 0, poos: 10 },
  { id: 'lifts-flapping', label: '10 leg lifts while flapping', seconds: 40, flaps: null, poos: 10 },
  { id: 'flapping', label: 'Flap with both feet down', seconds: 20, flaps: null, poos: 0 },
  { id: 'gliding', label: 'Glide', seconds: 10, flaps: 0, poos: 0 },
  { id: 'shuffling', label: 'Shuffle and step about', seconds: 10, flaps: 0, poos: 1 },
  { id: 'jumps', label: '5 jumps', seconds: 15, flaps: null, poos: 0 },
];

export type Who = 'adult' | 'child';

export interface Meta {
  type: 'meta';
  version: 1;
  take: Take;
  who: Who;
  width: number;
  height: number;
  model: string;
  started: string;
}

/** Time to get from the keyboard to your spot. */
export const COUNTDOWN_MS = 5000;

const round = (n: number) => Math.round(n * 1e4) / 1e4;

export class Recorder {
  state: 'idle' | 'countdown' | 'recording' = 'idle';
  frames = 0;
  private lines: string[] = [];
  private meta: Omit<Meta, 'type' | 'version' | 'started'> | null = null;
  private startAt = 0;

  constructor(private save: (text: string, filename: string) => void) {}

  arm(meta: Omit<Meta, 'type' | 'version' | 'started'>, now: number) {
    this.meta = meta;
    this.startAt = now + COUNTDOWN_MS;
    this.state = 'countdown';
    this.lines = [];
    this.frames = 0;
  }

  /** Seconds left in the countdown or in the take. */
  remaining(now: number): number {
    if (this.state === 'idle') return 0;
    const end = this.state === 'countdown' ? this.startAt : this.startAt + this.meta!.take.seconds * 1000;
    return Math.max(0, (end - now) / 1000);
  }

  tick(now: number) {
    if (this.state === 'countdown' && now >= this.startAt) {
      this.state = 'recording';
      const meta: Meta = { type: 'meta', version: 1, started: new Date().toISOString(), ...this.meta! };
      this.lines = [JSON.stringify(meta)];
    }
    if (this.state === 'recording' && this.remaining(now) === 0) this.stop();
  }

  frame(f: PoseFrame) {
    if (this.state !== 'recording') return;
    this.frames++;
    this.lines.push(
      JSON.stringify({ type: 'frame', t: round(f.t), lm: f.landmarks && f.landmarks.map((p) => p.map(round)) }),
    );
  }

  /** Saves what has been recorded. Cancelling during the countdown saves nothing. */
  stop() {
    if (this.state === 'recording' && this.frames) {
      const { take, who } = this.meta!;
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      this.save(this.lines.join('\n') + '\n', `geoff-${take.id}-${who}-${stamp}.jsonl`);
    }
    this.state = 'idle';
  }
}

export function parseRecording(text: string): { meta: Meta; frames: PoseFrame[] } {
  const records = text.split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const meta = records.find((r) => r.type === 'meta') as Meta | undefined;
  if (!meta) throw new Error('Not a Geoff recording: no meta line');
  const frames = records
    .filter((r) => r.type === 'frame')
    .map((r): PoseFrame => ({ t: r.t, landmarks: r.lm }));
  return { meta, frames };
}

export function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/x-ndjson' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

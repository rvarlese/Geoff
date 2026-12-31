// Every noise is made here from oscillators and hiss, so there is nothing to license.
import type { Noise } from '../game/game';

/** An original little waltz-time organ tune: semitones above C, one per beat, null to breathe. */
const TUNE = [
  7, 12, 16, 14, 12, 11, 12, 9, 5, 9, 12, 9, 7, 11, 14, 17, 16, 14,
  7, 12, 16, 19, 17, 16, 17, 14, 11, 14, 17, 11, 12, 16, 14, 12, null, null,
];
const BASS = [0, 0, -7, -5, 0, -7, -5, 0, 0, -5, -5, 0];
const pitch = (semitones: number) => 261.63 * 2 ** (semitones / 12);

export class Sound {
  muted = false;
  private out: GainNode;
  private hiss: AudioBuffer;
  private beat = 0;
  private nextBeat = 0;
  private sea: GainNode | null = null;

  constructor(private ac: BaseAudioContext = new AudioContext()) {
    this.out = ac.createGain();
    this.out.gain.value = 0.7;
    this.out.connect(ac.destination);
    this.hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = this.hiss.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  /** browsers only allow sound after a key press */
  wake() {
    if (this.ac instanceof AudioContext && this.ac.state === 'suspended') void this.ac.resume();
  }

  /** a loud squawk and splat, to find out whether the speakers are working */
  async test() {
    if (this.ac instanceof AudioContext) await this.ac.resume();
    if (this.muted) return 'Sound is off. Press M to turn it on.';
    if (this.ac.state !== 'running') return 'Chrome is blocking sound. Click the page, then press S again.';
    this.play({ name: 'squawk' });
    setTimeout(() => this.play({ name: 'splat' }), 600);
    return 'Playing a squawk and a splat. Hear nothing? Check the laptop volume and sound output.';
  }

  toggle() {
    this.muted = !this.muted;
    this.out.gain.value = this.muted ? 0 : 0.7;
    return this.muted;
  }

  play({ name, length, count }: Noise) {
    const t = this.ac.currentTime;
    switch (name) {
      case 'brawk':
        this.rush(t, 0.12, 2500, 1200, 0.5);
        this.voice(t, 0.14, 650, 1000, [[1500, 1500], [2900, 2900]], 0.8);
        return this.voice(t + 0.15, 0.45, 1050, 430, [[1900, 900], [3200, 2000]], 0.9, 38);
      case 'giggle':
        for (let i = 0; i < 5; i++)
          this.voice(t + i * 0.11, 0.07, 640 - i * 30, 560 - i * 30, [[900, 800], [2600, 2400]]);
        return;
      case 'cry':
        // two long wobbly wails
        this.voice(t, 0.5, 480, 600, [[800, 900], [1700, 1400]], 0.55, 7);
        return this.voice(t + 0.6, 0.8, 620, 380, [[900, 700], [1500, 1100]], 0.55, 7);
      case 'tick':
        // higher as the moment comes
        return this.tone(t, 0.09, 'square', 520 + (3 - (count ?? 3)) * 130, 520 + (3 - (count ?? 3)) * 130, 0.12);
      case 'now':
        return this.tone(t, 0.3, 'square', 1040, 1040, 0.16);
      case 'snatch':
        for (let i = 0; i < 3; i++) this.rush(t + i * 0.06, 0.05, 3400, 1600, 0.6);
        return this.tone(t, 0.18, 'sine', 400, 900, 0.25);
      case 'flap':
        return this.rush(t, 0.16, 500, 180, 0.5);
      case 'drop':
        return this.tone(t, length ?? 0.8, 'sine', 1500, 420, 0.12);
      case 'splat':
        this.rush(t, 0.22, 1800, 140, 0.9);
        return this.tone(t, 0.12, 'sine', 190, 60, 0.4);
      case 'oi':
        return this.voice(t, 0.42, 165, 230, [[500, 950], [380, 2100]]);
      case 'hmph':
        return this.voice(t, 0.55, 210, 105, [[600, 350], [1100, 900]]);
      case 'gasp':
        return this.voice(t, 0.5, 340, 620, [[350, 850], [2200, 1300]]);
      case 'chips':
        for (let i = 0; i < 4; i++) this.rush(t + i * 0.07, 0.05, 3200, 2000, 0.5);
        return;
      case 'parp':
        return this.tone(t, 0.35, 'sawtooth', 130, 70, 0.25);
      case 'squawk':
        this.voice(t, 0.16, 900, 700, [[1600, 1400], [3000, 2600]]);
        return this.voice(t + 0.2, 0.28, 1050, 620, [[1700, 1200], [3100, 2400]]);
    }
  }

  /**
   * Call every frame. @param playing the organ only plays during a run,
   * @param progress 0..1 through it, which speeds it up
   */
  music(playing: boolean, progress: number) {
    const t = this.ac.currentTime;
    this.waves(t);
    if (!playing) {
      this.nextBeat = 0;
      this.beat = 0;
      return;
    }
    if (this.nextBeat < t) this.nextBeat = t + 0.05;
    const length = 0.3 / (1 + 0.45 * progress);
    while (this.nextBeat < t + 0.2) {
      const note = TUNE[this.beat % TUNE.length];
      if (note !== null) this.organ(this.nextBeat, length * 0.9, pitch(note), 0.045);
      const bar = BASS[Math.floor(this.beat / 3) % BASS.length];
      // oom-pah-pah
      if (this.beat % 3 === 0) this.organ(this.nextBeat, length * 0.9, pitch(bar - 12), 0.07);
      else for (const up of [4, 7]) this.organ(this.nextBeat, length * 0.45, pitch(bar + up - 12), 0.022);
      this.nextBeat += length;
      this.beat++;
    }
  }

  private waves(t: number) {
    if (this.sea) return;
    const source = this.ac.createBufferSource();
    source.buffer = this.hiss;
    source.loop = true;
    const low = this.ac.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 450;
    this.sea = this.ac.createGain();
    this.sea.gain.value = 0.07;
    const swell = this.ac.createOscillator();
    swell.frequency.value = 0.13;
    const depth = this.ac.createGain();
    depth.gain.value = 0.05;
    swell.connect(depth).connect(this.sea.gain);
    source.connect(low).connect(this.sea).connect(this.out);
    source.start(t);
    swell.start(t);
  }

  /** a gain that starts quickly and dies away */
  private envelope(t: number, length: number, loud: number) {
    const g = this.ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(loud, t + 0.012);
    g.gain.setValueAtTime(loud, t + length * 0.6);
    g.gain.linearRampToValueAtTime(0, t + length);
    g.connect(this.out);
    return g;
  }

  private tone(t: number, length: number, type: OscillatorType, from: number, to: number, loud: number) {
    const o = this.ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.connect(this.envelope(t, length, loud));
    o.start(t);
    o.stop(t + length);
  }

  private rush(t: number, length: number, from: number, to: number, loud: number) {
    const source = this.ac.createBufferSource();
    source.buffer = this.hiss;
    const f = this.ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + length);
    source.connect(f).connect(this.envelope(t, length, loud));
    source.start(t, Math.random());
    source.stop(t + length);
  }

  /** a buzzing throat through two mouth shapes, which is near enough to a cartoon shout */
  private voice(t: number, length: number, from: number, to: number, mouths: number[][], level = 0.55, wobble = 0) {
    const throat = this.ac.createOscillator();
    throat.type = 'sawtooth';
    throat.frequency.setValueAtTime(from, t);
    throat.frequency.linearRampToValueAtTime(to, t + length);
    if (wobble) {
      const lfo = this.ac.createOscillator();
      lfo.frequency.value = wobble;
      const depth = this.ac.createGain();
      depth.gain.value = from * 0.06;
      lfo.connect(depth).connect(throat.frequency);
      lfo.start(t);
      lfo.stop(t + length);
    }
    const loud = this.envelope(t, length, level);
    for (const [start, end] of mouths) {
      const f = this.ac.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 6;
      f.frequency.setValueAtTime(start, t);
      f.frequency.linearRampToValueAtTime(end, t + length);
      throat.connect(f).connect(loud);
    }
    throat.start(t);
    throat.stop(t + length);
  }

  private organ(t: number, length: number, hz: number, loud: number) {
    const g = this.envelope(t, length, loud);
    for (const [times, type] of [[1, 'square'], [2.003, 'triangle']] as const) {
      const o = this.ac.createOscillator();
      o.type = type;
      o.frequency.value = hz * times;
      o.connect(g);
      o.start(t);
      o.stop(t + length);
    }
  }
}

// Camera + MediaPipe PoseLandmarker in, landmarks out. No drawing and no game code.
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Landmark, PoseFrame } from './landmarks';

export const MODELS = ['full', 'lite', 'heavy'] as const;
export type ModelName = (typeof MODELS)[number];
export type Aspect = '16:9' | '4:3';
export type TrackerState = 'off' | 'loading' | 'on' | 'error';

// The copy fetched by scripts/fetch-models.mjs comes first, so that no wifi is needed.
const modelUrls = (name: ModelName) => [
  `/mediapipe/models/pose_landmarker_${name}.task`,
  `https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_${name}/float16/1/pose_landmarker_${name}.task`,
];

const SIZES = { '16:9': { width: 1280, height: 720 }, '4:3': { width: 960, height: 720 } };

export class Tracker {
  state: TrackerState = 'off';
  error = '';
  model: ModelName | null = null;
  delegate: 'GPU' | 'CPU' = 'GPU';
  loadingModel: ModelName | null = null;
  aspect: Aspect = '16:9';
  fps = 0;
  /** Average brightness of the picture, 0..255 */
  luma: number | null = null;
  /** the camera in use, as the system names it */
  camera = '';
  /** the camera the player picked, or null for the browser's default */
  cameraId = localStorage.getItem('geoff.camera');
  private switching = false;
  last: PoseFrame | null = null;

  private landmarker: PoseLandmarker | null = null;
  private make: ((name: ModelName) => Promise<PoseLandmarker>) | null = null;
  private stream: MediaStream | null = null;
  private lastVideoTime = -1;
  private frames = 0;
  private fpsStart = 0;
  private lumaTimer = 0;
  private run = 0; // bumped by stop(), so that a half-finished start() gives up
  // fixed-size offscreen buffer for the brightness check (never resized)
  private probe = Object.assign(document.createElement('canvas'), { width: 32, height: 18 });

  constructor(readonly video: HTMLVideoElement, private onFrame: (f: PoseFrame) => void) {}

  get size() {
    return { width: this.video.videoWidth || 16, height: this.video.videoHeight || 9 };
  }

  async start(preferred: ModelName = 'full') {
    if (this.state === 'loading' || this.state === 'on') return;
    const run = ++this.run;
    this.state = 'loading';
    this.error = '';
    let step = 'Camera unavailable or permission denied';
    try {
      await this.openCamera();
      if (run !== this.run) return this.releaseCamera();

      step = 'Could not load MediaPipe';
      const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
      const fileset = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      const create = async (name: ModelName, delegate: 'GPU' | 'CPU') => {
        const from = (url: string) =>
          PoseLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: url, delegate },
            runningMode: 'VIDEO',
            numPoses: 1,
          });
        const [local, remote] = modelUrls(name);
        return from(local).catch(() => from(remote));
      };
      this.make = async (name) => {
        try {
          const landmarker = await create(name, 'GPU');
          this.delegate = 'GPU';
          return landmarker;
        } catch (e) {
          console.warn('GPU delegate failed, using CPU', e);
          const landmarker = await create(name, 'CPU');
          this.delegate = 'CPU';
          return landmarker;
        }
      };

      step = 'Pose model failed to load (no internet?)';
      let name = preferred;
      let landmarker: PoseLandmarker;
      try {
        landmarker = await this.make(name);
      } catch (e) {
        if (name === 'lite') throw e;
        console.warn('model load failed, falling back to lite', e);
        name = 'lite';
        landmarker = await this.make(name);
      }
      if (run !== this.run) return landmarker.close();

      this.landmarker = landmarker;
      this.model = name;
      this.state = 'on';
      this.frames = 0;
      this.fpsStart = performance.now();
      this.lumaTimer = window.setInterval(() => this.sampleLuma(), 500);
      this.loop(run);
    } catch (e) {
      if (run !== this.run) return;
      console.error(step, e);
      this.releaseCamera();
      this.state = 'error';
      this.error = step;
    }
  }

  stop() {
    this.run++;
    this.state = 'off';
    clearInterval(this.lumaTimer);
    this.releaseCamera();
    this.landmarker?.close();
    this.landmarker = null;
    this.model = null;
    this.loadingModel = null;
    this.last = null;
    this.fps = 0;
    this.luma = null;
  }

  /** Load the next model in the background, then swap between frames. */
  async cycleModel() {
    if (this.state !== 'on' || this.loadingModel || !this.make) return;
    const run = this.run;
    const next = MODELS[(MODELS.indexOf(this.model!) + 1) % MODELS.length];
    this.loadingModel = next;
    try {
      const landmarker = await this.make(next);
      if (run !== this.run) return landmarker.close();
      this.landmarker?.close();
      this.landmarker = landmarker;
      this.model = next;
    } catch (e) {
      console.warn('model swap failed, keeping', this.model, e);
    }
    if (run === this.run) this.loadingModel = null;
  }

  /** Use the next webcam, and remember it. Works whether or not the tracker is running. */
  async cycleCamera() {
    if (this.state === 'loading' || this.switching) return 'One moment…';
    this.switching = true;
    const running = this.state === 'on';
    try {
      // names are only given once the camera has been allowed
      const probe = running ? null : await navigator.mediaDevices.getUserMedia({ video: true });
      const current = probe?.getVideoTracks()[0].getSettings().deviceId ?? this.stream?.getVideoTracks()[0].getSettings().deviceId;
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput');
      probe?.getTracks().forEach((t) => t.stop());
      if (!cameras.length) return 'No camera found.';
      const from = cameras.findIndex((d) => d.deviceId === (this.cameraId ?? current));
      const next = cameras[(from + 1) % cameras.length];
      this.cameraId = next.deviceId;
      localStorage.setItem('geoff.camera', next.deviceId);
      this.camera = next.label;
      if (running) await this.openCamera();
      return `Camera: ${this.camera}` + (cameras.length > 1 ? '' : ' (the only one Chrome can see)');
    } catch (e) {
      console.warn('camera switch failed', e);
      return 'Could not switch camera. Check that Chrome is allowed to use it.';
    } finally {
      this.switching = false;
    }
  }

  /** 16:9 crops many webcams' sensors, so 4:3 can show more of the body from the same spot. */
  async toggleAspect() {
    this.aspect = this.aspect === '16:9' ? '4:3' : '16:9';
    if (this.state === 'on') await this.openCamera().catch((e) => console.warn('aspect switch failed', e));
  }

  private async openCamera() {
    this.releaseCamera();
    const size = SIZES[this.aspect];
    const video = { width: { ideal: size.width }, height: { ideal: size.height }, frameRate: { ideal: 30 } };
    const open = (which: MediaTrackConstraints) =>
      navigator.mediaDevices.getUserMedia({ video: { ...video, ...which }, audio: false });
    // a remembered camera that has since been unplugged falls back to the default one
    this.stream = this.cameraId
      ? await open({ deviceId: { exact: this.cameraId } }).catch(() => open({ facingMode: 'user' }))
      : await open({ facingMode: 'user' });
    this.camera = this.stream.getVideoTracks()[0].label;
    this.video.srcObject = this.stream;
    await this.video.play();
    this.lastVideoTime = -1;
  }

  private releaseCamera() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }

  private loop(run: number) {
    if (run !== this.run) return;
    const v = this.video;
    // only run detection when the camera has produced a new frame
    if (v.readyState >= 2 && v.currentTime !== this.lastVideoTime && this.landmarker) {
      this.lastVideoTime = v.currentTime;
      const t = performance.now();
      try {
        const found = this.landmarker.detectForVideo(v, t).landmarks[0];
        const landmarks = found
          ? found.map((p): Landmark => [p.x, p.y, p.z, p.visibility ?? 0])
          : null;
        this.frames++;
        this.last = { t, landmarks };
        this.onFrame(this.last);
      } catch (e) {
        console.warn('detect failed', e);
      }
    }
    const now = performance.now();
    if (now - this.fpsStart >= 1000) {
      this.fps = (this.frames * 1000) / (now - this.fpsStart);
      this.frames = 0;
      this.fpsStart = now;
    }
    requestAnimationFrame(() => this.loop(run));
  }

  private sampleLuma() {
    const ctx = this.probe.getContext('2d', { willReadFrequently: true });
    if (!ctx || this.video.readyState < 2) return;
    ctx.drawImage(this.video, 0, 0, 32, 18);
    const d = ctx.getImageData(0, 0, 32, 18).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    this.luma = sum / (d.length / 4);
  }
}

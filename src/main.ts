import '@fontsource/caveat-brush';
import '@fontsource/luckiest-guy';
import { Flight, STEP } from './game/flight';
import { Detector } from './gestures/detector';
import { count, judge, type Count } from './gestures/replay';
import { signals } from './gestures/signals';
import type { InputEvent } from './input';
import { drawFlight } from './render/flight';
import { drawGeoff } from './render/art/geoff';
import { drawMoves } from './render/moves';
import { drawSession } from './render/session';
import { addScore, loadScores, qualifies, saveScores } from './scores';
import { Sound } from './render/sound';
import { Session } from './session';
import { setupMeters, updatePanel } from './render/panel';
import { drawPreview } from './render/preview';
import { download, Recorder, TAKES, type Who } from './tracking/recorder';
import { Tracker } from './tracking/tracker';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>('video');
const canvas = $<HTMLCanvasElement>('preview');

let take = 0;
let who: Who = 'adult';

const flightCanvas = $<HTMLCanvasElement>('flight');

type Screen = 'start' | 'game' | 'end' | 'tracking';
let screen: Screen = 'start';
/** camera lag, adjusted with [ and ]; only the body controls have any */
let cameraLag = Number(localStorage.getItem('geoff.lag') ?? 150);
let session = new Session(cameraLag / 1000);
let inset = false;
// made on the first key press, which is when a browser will allow it
let sound: Sound | null = null;
const picture = document.createElement('canvas');

let flight = new Flight();
let detector = new Detector(16 / 9);
let aspect = 16 / 9;
let totals: Count = { flaps: 0, poos: 0 };
// A second detector that starts fresh with each take, exactly as a replay of the file would.
let takeDetector: Detector | null = null;
let takeCount: Count = { flaps: 0, poos: 0 };

const recorder = new Recorder((text, filename) => {
  const passed = judge(TAKES[take], takeCount);
  $('result').textContent = `Last take: ${takeCount.flaps} flaps, ${takeCount.poos} poos ${passed ? '✓' : '✗'}`;
  $('result').className = passed ? 'good' : 'bad';
  download(text, filename);
});

/** Keyboard and body both come through here. */
function send(e: InputEvent) {
  flight.apply(e);
  count([e], totals);
}

const tracker = new Tracker(video, (frame) => {
  if (screen !== 'tracking') {
    // the end card needs no tracking
    if (screen === 'game') session.frame(frame, tracker.size.width / tracker.size.height);
    drawPreview(picture, video, frame.landmarks);
    return;
  }
  const now = tracker.size.width / tracker.size.height;
  if (now !== aspect) detector = new Detector((aspect = now));
  detector.push(frame).forEach(send);
  if (recorder.state === 'recording') {
    takeDetector ??= new Detector(aspect);
    count(takeDetector.push(frame), takeCount);
  }
  recorder.frame(frame);
  drawPreview(canvas, video, frame.landmarks);
});

function show(next: Screen) {
  screen = next;
  $('start').hidden = next !== 'start';
  $('game').hidden = next !== 'game' && next !== 'end';
  $('end').hidden = next !== 'end';
  $('live').hidden = next !== 'tracking';
}

function play() {
  session = new Session(cameraLag / 1000);
  show('game');
  // does nothing if the camera is already running
  void tracker.start();
}

function showEnd() {
  const game = session.game;
  $('end-score').textContent = String(game.score);
  $('end-hits').textContent = game.hits === 1 ? '1 person' : `${game.hits} people`;
  $('end-combo').textContent = String(game.bestStreak);
  $('end-rank').textContent = game.rank;
  show('end');
  const scores = loadScores(localStorage);
  listScores(scores);
  $('name-form').hidden = !qualifies(scores, game.score);
  if (!$('name-form').hidden) {
    $<HTMLInputElement>('name').value = '';
    $('name').focus();
  }
}

function listScores(scores: ReturnType<typeof loadScores>) {
  $('scores').replaceChildren(
    ...scores.slice(0, 5).map(({ name, score }) => {
      const row = document.createElement('li');
      const points = document.createElement('b');
      points.textContent = String(score);
      row.append(name, points);
      return row;
    }),
  );
  $('best').textContent = scores.length ? `Top menace: ${scores[0].name}, ${scores[0].score}` : '';
}

function closeNameForm() {
  $('name-form').hidden = true;
  $('name').blur();
}

$('name-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $<HTMLInputElement>('name').value.trim();
  if (name) {
    const scores = addScore(loadScores(localStorage), name, session.game.score);
    saveScores(localStorage, scores);
    listScores(scores);
  }
  closeNameForm();
});

function startTracking() {
  flight = new Flight();
  detector = new Detector(aspect);
  totals = { flaps: 0, poos: 0 };
  show('tracking');
  void tracker.start();
}

function back() {
  recorder.stop();
  tracker.stop();
  picture.width = 0;
  canvas.getContext('2d')!.clearRect(0, 0, canvas.width, canvas.height);
  show('start');
}

function toggleRecording() {
  if (recorder.state !== 'idle') return recorder.stop();
  if (tracker.state !== 'on') return;
  takeDetector = null;
  takeCount = { flaps: 0, poos: 0 };
  recorder.arm({ take: TAKES[take], who, model: tracker.model!, ...tracker.size }, performance.now());
}

/** The keyboard drives whichever of the two is on screen. */
function key(e: InputEvent) {
  if (screen === 'game') session.input(e);
  else if (screen === 'tracking') send(e);
}

addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown') key({ type: 'sink', on: false });
});

addEventListener('keydown', (e) => {
  sound ??= new Sound();
  sound.wake();
  // while a name is being typed, the letters are not commands
  if (e.target instanceof HTMLInputElement) {
    if (e.code === 'Escape') closeNameForm();
    return;
  }
  if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  // on any screen: the next webcam
  if (e.code === 'KeyW') {
    void tracker.cycleCamera().then((message) => {
      $('sound-status').textContent = message;
      $('lag').textContent = message;
      // not for the whole run on the big screen
      setTimeout(() => $('lag').textContent === message && ($('lag').textContent = ''), 4000);
    });
    return;
  }
  switch (e.code) {
    case 'ArrowUp':
      return key({ type: 'flap', strength: 1 });
    case 'ArrowDown':
      return key({ type: 'sink', on: true });
    case 'Space':
      return key({ type: 'poo' });
    case 'KeyM':
      $('sound-status').textContent = sound.toggle() ? 'Sound off' : 'Sound on';
      return;
    case 'KeyS':
      void sound.test().then((message) => ($('sound-status').textContent = message));
      return;
    case 'Escape':
      return back();
    case 'KeyF':
      if (document.fullscreenElement) void document.exitFullscreen();
      else void document.documentElement.requestFullscreen();
      return;
    case 'Enter':
      if (screen === 'start' || screen === 'end') play();
      else if (screen === 'game') {
        // with no camera there is nothing to check: go straight up
        do session.skip();
        while (tracker.state === 'error' && session.phase !== 'flying');
      }
      else if (screen === 'tracking' && tracker.state === 'error') startTracking();
      return;
    case 'KeyT':
      if (screen === 'start') startTracking();
      return;
    case 'BracketLeft':
    case 'BracketRight':
      cameraLag = Math.max(0, cameraLag + (e.code === 'BracketLeft' ? -10 : 10));
      localStorage.setItem('geoff.lag', String(cameraLag));
      $('lag').textContent = `Camera lag ${cameraLag} ms (from your next go)`;
      return;
    case 'KeyD':
      if (screen === 'game') inset = !inset;
      break;
    case 'KeyQ':
      if (screen === 'game') void tracker.cycleModel();
      break;
  }
  if (screen !== 'tracking') return;
  const digit = Number(e.key);
  if (digit >= 1 && digit <= TAKES.length && recorder.state === 'idle') take = digit - 1;
  switch (e.code) {
    case 'KeyV':
      $('view').classList.toggle('camera-big');
      break;
    case 'KeyD':
      $('panel').hidden = !$('panel').hidden;
      break;
    case 'KeyQ':
      void tracker.cycleModel();
      break;
    case 'KeyA':
      if (recorder.state === 'idle') void tracker.toggleAspect();
      break;
    case 'KeyC':
      if (recorder.state === 'idle') who = who === 'adult' ? 'child' : 'adult';
      break;
    case 'KeyR':
      toggleRecording();
      break;
  }
});

let last = performance.now();
let owed = 0;

function frame(now: number) {
  // fixed steps; a long stall (hidden tab) is not caught up
  owed = Math.min(0.25, owed + (now - last) / 1000);
  last = now;
  recorder.tick(now);
  if (screen === 'start') drawMoves(moves, now / 1000);
  if (screen === 'game' || screen === 'end') {
    for (; owed >= STEP; owed -= STEP) session.step();
    const status =
      tracker.state === 'error'
        ? 'No camera. Press Enter to use the keys.'
        : tracker.state === 'loading'
          ? 'Waking up the camera…'
          : inset
            ? `${tracker.fps.toFixed(0)} fps · ${tracker.model} · ${tracker.camera}`
            : session.phase === 'stand'
              ? `Camera: ${tracker.camera} (W to change)`
              : '';
    drawSession($<HTMLCanvasElement>('stage'), session, { picture, status, inset });
    for (const noise of session.game.noises.splice(0)) sound?.play(noise);
    if (screen === 'game' && session.game.state === 'done') showEnd();
  }
  sound?.music(screen === 'game' && session.phase === 'flying' && !session.paused && session.game.state === 'flying', session.game.time / 60);
  if (screen === 'tracking') {
    for (; owed >= STEP; owed -= STEP) flight.step();
    drawFlight(flightCanvas, flight);
    $('totals').textContent = `${totals.flaps} flaps · ${totals.poos} poos · ${flight.sinking ? 'sinking' : 'gliding'}`;
    updatePanel(tracker, signals(tracker.last?.landmarks ?? null, tracker.size.width / tracker.size.height));

    $('take').textContent = `${take + 1}. ${TAKES[take].label} · ${who}`;
    const left = Math.ceil(recorder.remaining(now));
    $('rec').hidden = recorder.state === 'idle';
    $('rec').classList.toggle('on', recorder.state === 'recording');
    $('rec-count').textContent = String(left);
    $('rec-title').textContent =
      recorder.state === 'countdown'
        ? `Get ready: ${TAKES[take].label}`
        : `● ${TAKES[take].label} · ${takeCount.flaps} flaps, ${takeCount.poos} poos`;
  } else if (screen === 'start') owed = 0; // a game keeps its leftover time for the next frame
  requestAnimationFrame(frame);
}

// the canvas cannot use a font until it has been asked for
void document.fonts.load("40px 'Caveat Brush'");
// Geoff on the title screen and on the stamp
void document.fonts.load("40px 'Luckiest Guy'");
for (const id of ['title-geoff', 'stamp-geoff']) {
  const c = $<HTMLCanvasElement>(id).getContext('2d')!;
  drawGeoff(c, 150, 130, { wing: 0.8, tank: 5 });
}
const moves = [...document.querySelectorAll<HTMLCanvasElement>('#moves canvas')];
setupMeters();
listScores(loadScores(localStorage));
show('start');
requestAnimationFrame(frame);

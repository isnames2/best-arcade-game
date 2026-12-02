// Starlight Salvage — boot, the frame loop and the screens. The game runs
// in a logical 960x540 field scaled to the window; ?shot=start|play|end
// stages one deterministic scene for a screenshot instead of playing.
import { FIELD } from './config.js';
import { World, EVENT_COLLECT, EVENT_GOLDEN, EVENT_HIT, EVENT_WAVE, EVENT_OVER } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();
const world = new World();

let screen = SCREEN_TITLE;
let best = 0;
let paused = false;
let thrusting = false;
let last = performance.now();
let acc = 0;

function fitCanvas() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  const ox = (canvas.width - FIELD.width * scale) / 2;
  const oy = (canvas.height - FIELD.height * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  return { scale, ox, oy };
}

let view = fitCanvas();
window.addEventListener('resize', () => {
  view = fitCanvas();
});

/** Pointer position in logical field coordinates, or null. */
function pointerField() {
  if (!input.pointer.seen) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const px = input.pointer.x * dpr;
  const py = input.pointer.y * dpr;
  return {
    x: (px - view.ox) / view.scale,
    y: (py - view.oy) / view.scale,
  };
}

/** Thrust direction for this frame: pointer first, keys add in. */
function thrustForFrame() {
  let tx = 0;
  let ty = 0;
  const p = pointerField();
  if (p !== null && screen === SCREEN_PLAY) {
    const dx = p.x - world.ship.x;
    const dy = p.y - world.ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) {
      tx += dx / d;
      ty += dy / d;
    }
  }
  const kv = input.keyVector();
  if (kv !== null) {
    tx += kv.x;
    ty += kv.y;
  }
  const len = Math.hypot(tx, ty);
  if (len < 0.01) return null;
  return { x: tx / len, y: ty / len };
}

function handleEvents(events) {
  if (events & EVENT_GOLDEN) audio.golden();
  else if (events & EVENT_COLLECT) audio.pickup(world.combo);
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    audio.over();
    best = Math.max(best, world.score);
    screen = SCREEN_OVER;
  }
}

function startGame() {
  audio.unlock();
  audio.click();
  world.reset((Date.now() % 2147483647) | 1);
  screen = SCREEN_PLAY;
  paused = false;
}

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (input.consume('m')) audio.toggleMute();
  if (input.consume('p') && screen === SCREEN_PLAY) paused = !paused;

  if (screen === SCREEN_TITLE) {
    if (input.consume('enter') || input.consumeClick()) startGame();
    world.stepAmbient(STEP);
  } else if (screen === SCREEN_PLAY && !paused) {
    const thrust = thrustForFrame();
    thrusting = thrust !== null;
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) {
      handleEvents(world.step(STEP, thrust));
      acc -= STEP;
      n += 1;
    }
  } else if (screen === SCREEN_OVER) {
    if (input.consume('r') || input.consumeClick()) startGame();
    world.step(STEP, null);
  }

  draw(ctx, world, screen, best, thrusting);
  if (paused && screen === SCREEN_PLAY) {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 20, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#eef4ff';
    ctx.font = "800 34px 'Trebuchet MS', Verdana, sans-serif";
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', FIELD.width / 2, FIELD.height / 2);
    ctx.restore();
  }
  requestAnimationFrame(frame);
}

// Screenshot mode: stage one scene, draw it once, and stop.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot !== null) {
  const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;
  const staged = stageShot(shot, world, seed);
  screen = staged.screen;
  best = staged.best;
  draw(ctx, world, screen, best, false);
  window.__shotDone = true;
} else {
  requestAnimationFrame(frame);
}

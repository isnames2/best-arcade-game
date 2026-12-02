// Starlight Salvage — the screenshot scenes behind ?shot=start|play|end.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
import { FIELD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const STEP = 1 / 60;
const START_SECONDS = 5;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 600;

/**
 * Steer toward the nearest pod, pushed away from close debris. `cautious`
 * is the play pilot (it dodges); the end pilot is reckless on purpose, so
 * a hurried player is caught out once the rocks speed up.
 */
function autopilot(world, cautious) {
  const ship = world.ship;
  let pod = null;
  let bestD = Infinity;
  for (const p of world.pods) {
    const d = (p.x - ship.x) ** 2 + (p.y - ship.y) ** 2;
    if (d < bestD) {
      bestD = d;
      pod = p;
    }
  }
  let tx = FIELD.width / 2 - ship.x;
  let ty = FIELD.height / 2 - ship.y;
  if (pod !== null) {
    tx = pod.x - ship.x;
    ty = pod.y - ship.y;
  }
  if (cautious) {
    for (const rock of world.debris) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 130 * 130 && d2 > 1) {
        const d = Math.sqrt(d2);
        const push = (130 - d) / 130;
        tx += (dx / d) * push * 420;
        ty += (dy / d) * push * 420;
      }
    }
  }
  const len = Math.hypot(tx, ty);
  if (len < 1) return null;
  return { x: tx / len, y: ty / len };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world, seed) {
  world.reset(seed);
  if (name !== 'play' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.stepAmbient(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const cautious = name === 'play';
  for (let i = 0; i < limit / STEP; i += 1) {
    const thrust = autopilot(world, cautious);
    world.step(STEP, thrust);
    if (world.over) break;
  }
  return { screen: world.over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
}

// Starlight Salvage — the simulation. One World owns the ship, the pods,
// the debris, the particles and the score; it knows nothing about the
// canvas or the keys. A fixed step keeps the game deterministic: the same
// seed and the same steering always play the same game.
import { FIELD, SHIP, CORE, POD, GOLDEN_POD, DEBRIS, COMBO, WAVE, LIVES } from './config.js';
import { makeRandom } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_COLLECT = 1;
export const EVENT_GOLDEN = 2;
export const EVENT_HIT = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;

const TAU = Math.PI * 2;

function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export class World {
  constructor() {
    this.random = makeRandom(1);
    this.reset(1);
  }

  reset(seed) {
    this.random = makeRandom(seed);
    const r = this.random;
    this.time = 0;
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.wave = 1;
    this.waveQuota = 0;
    this.lives = LIVES;
    this.collected = 0;
    this.over = false;
    this.shake = 0;
    this.banner = null;
    this.podTimer = 0.4;
    this.goldenTimer = GOLDEN_POD.spawnEverySeconds;
    this.ship = {
      x: FIELD.width / 2,
      y: FIELD.height - 90,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      invuln: 0,
    };
    this.pods = [];
    this.debris = [];
    this.particles = [];
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({
        x: r.range(0, FIELD.width),
        y: r.range(0, FIELD.height),
        r: r.range(0.5, 1.8),
        tw: r.range(0, TAU),
      });
    }
    for (let i = 0; i < 3; i += 1) this.spawnPod();
    for (let i = 0; i < this.targetDebrisCount(); i += 1) this.spawnDebris(true);
  }

  targetDebrisCount() {
    return Math.min(DEBRIS.baseCount + (this.wave - 1) * DEBRIS.perWave, DEBRIS.maxCount);
  }

  debrisSpeed() {
    return 1 + (this.wave - 1) * DEBRIS.speedPerWave;
  }

  edgePoint(margin) {
    const r = this.random;
    const side = r.int(0, 3);
    if (side === 0) return { x: r.range(0, FIELD.width), y: -margin };
    if (side === 1) return { x: FIELD.width + margin, y: r.range(0, FIELD.height) };
    if (side === 2) return { x: r.range(0, FIELD.width), y: FIELD.height + margin };
    return { x: -margin, y: r.range(0, FIELD.height) };
  }

  spawnPod() {
    const r = this.random;
    const p = this.edgePoint(20);
    const a = Math.atan2(FIELD.height / 2 - p.y, FIELD.width / 2 - p.x) + r.range(-0.7, 0.7);
    const speed = r.range(POD.driftMin, POD.driftMax);
    this.pods.push({
      kind: 'pod',
      x: p.x,
      y: p.y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: POD.radius,
      life: POD.lifeSeconds,
      pulse: r.range(0, TAU),
    });
  }

  spawnGolden() {
    const r = this.random;
    const a = r.angle();
    const d = r.range(55, CORE.hotRadius);
    this.pods.push({
      kind: 'golden',
      x: CORE.x + Math.cos(a) * d,
      y: CORE.y + Math.sin(a) * d,
      vx: r.range(-14, 14),
      vy: r.range(-14, 14),
      r: GOLDEN_POD.radius,
      life: GOLDEN_POD.lifeSeconds,
      pulse: r.range(0, TAU),
    });
  }

  spawnDebris(anywhere) {
    const r = this.random;
    let x;
    let y;
    if (anywhere) {
      x = r.range(40, FIELD.width - 40);
      y = r.range(40, FIELD.height - 40);
      // Keep the launch pad clear so a fresh game never opens on a rock.
      if (dist2(x, y, FIELD.width / 2, FIELD.height - 90) < 120 * 120) {
        x = r.range(40, 200);
        y = r.range(40, 160);
      }
    } else {
      const p = this.edgePoint(30);
      x = p.x;
      y = p.y;
    }
    const a = Math.atan2(FIELD.height / 2 - y, FIELD.width / 2 - x) + r.range(-0.9, 0.9);
    const speed = r.range(DEBRIS.speedMin, DEBRIS.speedMax) * this.debrisSpeed();
    this.debris.push({
      x,
      y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r: r.range(DEBRIS.radiusMin, DEBRIS.radiusMax),
      rot: r.angle(),
      spin: r.range(-DEBRIS.spinMax, DEBRIS.spinMax),
      sides: r.int(5, 7),
    });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const a = this.random.angle();
      const s = this.random.range(speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: this.random.range(0.3, 0.8),
        maxLife: 0.8,
        color,
        size: this.random.range(1.5, 3.5),
      });
    }
  }

  collectPod(pod) {
    const isGolden = pod.kind === 'golden';
    if (this.comboTimer > 0) this.combo = Math.min(this.combo + 1, COMBO.max);
    else this.combo = 1;
    this.comboTimer = COMBO.windowSeconds;
    const base = isGolden ? GOLDEN_POD.value : POD.value;
    this.score += base * this.combo;
    this.collected += 1;
    this.waveQuota += 1;
    this.burst(pod.x, pod.y, isGolden ? '#ffd94d' : '#39e6c3', isGolden ? 18 : 10, 130);
    return isGolden ? EVENT_GOLDEN : EVENT_COLLECT;
  }

  hitDebris(rock) {
    this.lives -= 1;
    this.ship.invuln = SHIP.invulnerableSeconds;
    this.shake = 16;
    this.combo = 0;
    this.comboTimer = 0;
    this.burst(this.ship.x, this.ship.y, '#ff5d73', 26, 220);
    this.burst(this.ship.x, this.ship.y, '#e8f4ff', 12, 160);
    // Shove the ship clear of the rock so one hit cannot chain into two.
    const dx = this.ship.x - rock.x;
    const dy = this.ship.y - rock.y;
    const d = Math.hypot(dx, dy) || 1;
    this.ship.vx = (dx / d) * 260;
    this.ship.vy = (dy / d) * 260;
    if (this.lives <= 0) {
      this.over = true;
      this.burst(this.ship.x, this.ship.y, '#ffb347', 40, 300);
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /** Advance the world by dt seconds. `thrust` is a unit {x, y} or null. */
  step(dt, thrust) {    this.time += dt;
    if (this.shake > 0) this.shake *= Math.exp(-6 * dt);
    if (this.banner !== null) {
      this.banner.timer -= dt;
      if (this.banner.timer <= 0) this.banner = null;
    }
    // Particles always animate, even after the game is over.
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    if (this.over) return EVENT_NONE;

    const ship = this.ship;
    if (thrust !== null) {
      ship.vx += thrust.x * SHIP.thrust * dt;
      ship.vy += thrust.y * SHIP.thrust * dt;
    }
    const damp = Math.exp(-SHIP.drag * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < SHIP.radius) {
      ship.x = SHIP.radius;
      ship.vx = Math.abs(ship.vx) * 0.5;
    } else if (ship.x > FIELD.width - SHIP.radius) {
      ship.x = FIELD.width - SHIP.radius;
      ship.vx = -Math.abs(ship.vx) * 0.5;
    }
    if (ship.y < SHIP.radius) {
      ship.y = SHIP.radius;
      ship.vy = Math.abs(ship.vy) * 0.5;
    } else if (ship.y > FIELD.height - SHIP.radius) {
      ship.y = FIELD.height - SHIP.radius;
      ship.vy = -Math.abs(ship.vy) * 0.5;
    }
    if (speed > 30) {
      const want = Math.atan2(ship.vy, ship.vx);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= TAU;
      while (diff < -Math.PI) diff += TAU;
      ship.angle += diff * Math.min(1, SHIP.turn * dt);
    }
    if (ship.invuln > 0) ship.invuln -= dt;

    // Spawning.
    this.podTimer -= dt;
    if (this.podTimer <= 0) {
      this.podTimer = POD.spawnEverySeconds;
      if (this.pods.filter((p) => p.kind === 'pod').length < POD.maxOnField) this.spawnPod();
    }
    this.goldenTimer -= dt;
    if (this.goldenTimer <= 0) {
      this.goldenTimer = GOLDEN_POD.spawnEverySeconds;
      this.spawnGolden();
    }
    while (this.debris.length < this.targetDebrisCount()) this.spawnDebris(false);

    // Pods drift and expire.
    for (let i = this.pods.length - 1; i >= 0; i -= 1) {
      const pod = this.pods[i];
      pod.x += pod.vx * dt;
      pod.y += pod.vy * dt;
      pod.life -= dt;
      pod.pulse += dt * 4;
      if (pod.life <= 0 || pod.x < -40 || pod.x > FIELD.width + 40 || pod.y < -40 || pod.y > FIELD.height + 40) {
        this.pods.splice(i, 1);
      }
    }

    // Debris tumbles and wraps around the field.
    for (const rock of this.debris) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
      if (rock.x < -50) rock.x = FIELD.width + 40;
      else if (rock.x > FIELD.width + 50) rock.x = -40;
      if (rock.y < -50) rock.y = FIELD.height + 40;
      else if (rock.y > FIELD.height + 50) rock.y = -40;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    let events = EVENT_NONE;
    // Collect pods.
    const shipR = SHIP.radius;
    for (let i = this.pods.length - 1; i >= 0; i -= 1) {
      const pod = this.pods[i];
      const rr = shipR + pod.r;
      if (dist2(ship.x, ship.y, pod.x, pod.y) < rr * rr) {
        events |= this.collectPod(pod);
        this.pods.splice(i, 1);
      }
    }
    // Hit debris.
    if (ship.invuln <= 0) {
      for (const rock of this.debris) {
        const rr = shipR + rock.r - 3;
        if (dist2(ship.x, ship.y, rock.x, rock.y) < rr * rr) {
          events |= this.hitDebris(rock);
          break;
        }
      }
    }

    // Wave up once the quota is met.
    if (this.waveQuota >= WAVE.quota(this.wave)) {
      this.wave += 1;
      this.waveQuota = 0;
      this.banner = { text: `WAVE ${this.wave}`, timer: 1.6 };
      events |= EVENT_WAVE;
    }
    return events;
  }

  /**
   * Advance only the scenery: stars, pods, debris and particles drift, but
   * the ship never moves, nothing is collected and nothing can hit it. The
   * title screen uses this so the field feels alive behind the panel while
   * the score stays at zero.
   */
  stepAmbient(dt) {
    this.time += dt;
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    this.podTimer -= dt;
    if (this.podTimer <= 0) {
      this.podTimer = POD.spawnEverySeconds;
      if (this.pods.filter((p) => p.kind === 'pod').length < POD.maxOnField) this.spawnPod();
    }
    for (let i = this.pods.length - 1; i >= 0; i -= 1) {
      const pod = this.pods[i];
      pod.x += pod.vx * dt;
      pod.y += pod.vy * dt;
      pod.life -= dt;
      pod.pulse += dt * 4;
      if (pod.life <= 0 || pod.x < -40 || pod.x > FIELD.width + 40 || pod.y < -40 || pod.y > FIELD.height + 40) {
        this.pods.splice(i, 1);
      }
    }
    for (const rock of this.debris) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.rot += rock.spin * dt;
      if (rock.x < -50) rock.x = FIELD.width + 40;
      else if (rock.x > FIELD.width + 50) rock.x = -40;
      if (rock.y < -50) rock.y = FIELD.height + 40;
      else if (rock.y > FIELD.height + 50) rock.y = -40;
    }
  }
}

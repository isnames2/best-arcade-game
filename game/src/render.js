// Starlight Salvage — everything the player sees, drawn in Canvas. One
// draw() per frame: the field, the station core, the ship, the pods, the
// debris, the particles and the HUD, then the screen on top.
import { FIELD, SHIP, CORE, COMBO, WAVE, COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const FONT = "'Trebuchet MS', Verdana, sans-serif";

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStars(ctx, world) {
  ctx.save();
  for (const s of world.stars) {
    const a = 0.35 + 0.35 * Math.sin(world.time * 1.5 + s.tw);
    ctx.globalAlpha = a;
    ctx.fillStyle = COLORS.star;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCore(ctx, world) {
  const { x, y } = CORE;
  ctx.save();
  ctx.translate(x, y);
  // Hot ring: the golden pods drift inside this circle.
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, CORE.hotRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Rotating broken ring station.
  ctx.rotate(world.time * 0.12);
  ctx.strokeStyle = COLORS.coreRing;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, CORE.radius, 0.3, Math.PI * 2 - 0.9);
  ctx.stroke();
  ctx.strokeStyle = '#7a4a28';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, CORE.radius - 12, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2;
    ctx.strokeStyle = COLORS.coreRing;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (CORE.radius - 12), Math.sin(a) * (CORE.radius - 12));
    ctx.lineTo(Math.cos(a) * CORE.radius, Math.sin(a) * CORE.radius);
    ctx.stroke();
  }
  ctx.rotate(-world.time * 0.12);
  // Glowing heart.
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
  glow.addColorStop(0, 'rgba(255, 179, 71, 0.9)');
  glow.addColorStop(1, 'rgba(255, 179, 71, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.coreGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPod(ctx, pod) {
  const pulse = 1 + 0.18 * Math.sin(pod.pulse);
  const color = pod.kind === 'golden' ? COLORS.golden : COLORS.pod;
  const glowColor = pod.kind === 'golden' ? COLORS.goldenGlow : COLORS.podGlow;
  const fade = pod.life < 2 ? 0.4 + 0.6 * Math.abs(Math.sin(pod.life * 6)) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  const halo = ctx.createRadialGradient(pod.x, pod.y, 1, pod.x, pod.y, pod.r * 3.2 * pulse);
  halo.addColorStop(0, glowColor);
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(pod.x, pod.y, pod.r * 3.2 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(pod.x, pod.y, pod.r * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(pod.x - pod.r * 0.25, pod.y - pod.r * 0.25, pod.r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  if (pod.kind === 'golden') {
    ctx.strokeStyle = COLORS.golden;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pod.x, pod.y, pod.r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDebris(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.fillStyle = COLORS.debris;
  ctx.strokeStyle = COLORS.debrisDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < rock.sides; i += 1) {
    const a = (i / rock.sides) * Math.PI * 2;
    const rr = rock.r * (0.78 + 0.22 * Math.sin(i * 2.7 + rock.sides));
    if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.debrisDark;
  ctx.beginPath();
  ctx.arc(-rock.r * 0.3, -rock.r * 0.2, rock.r * 0.18, 0, Math.PI * 2);
  ctx.arc(rock.r * 0.35, rock.r * 0.3, rock.r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, thrusting) {
  const blink = ship.invuln > 0 && Math.floor(ship.invuln * 12) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (blink) ctx.globalAlpha = 0.35;
  if (thrusting) {
    const len = 14 + Math.random() * 8;
    const flame = ctx.createLinearGradient(-10, 0, -10 - len, 0);
    flame.addColorStop(0, '#fff3a0');
    flame.addColorStop(0.5, COLORS.flame);
    flame.addColorStop(1, 'rgba(255, 93, 115, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - len, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = COLORS.ship;
  ctx.strokeStyle = COLORS.shipAccent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = COLORS.shipAccent;
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  // Score, top centre.
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('S C O R E', FIELD.width / 2, 12);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText(String(world.score), FIELD.width / 2, 28);
  // Combo under the score.
  if (world.combo > 1) {
    ctx.fillStyle = COLORS.golden;
    ctx.font = `800 15px ${FONT}`;
    ctx.fillText(`COMBO x${world.combo}`, FIELD.width / 2, 66);
    const w = 90 * (world.comboTimer / COMBO.windowSeconds);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
    ctx.fillRect(FIELD.width / 2 - 45, 86, 90, 4);
    ctx.fillStyle = COLORS.golden;
    ctx.fillRect(FIELD.width / 2 - 45, 86, w, 4);
  }
  // Lives, top left, as little ships.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('SHIPS', 16, 12);
  for (let i = 0; i < world.lives; i += 1) {
    const x = 24 + i * 26;
    const y = 40;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = COLORS.ship;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-7, -7);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  // Wave, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 13px ${FONT}`;
  ctx.fillText('WAVE', FIELD.width - 16, 12);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(String(world.wave), FIELD.width - 16, 28);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(`${world.waveQuota} / ${WAVE.quota(world.wave)} pods`, FIELD.width - 16, 62);
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 26, 0.82)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(143, 163, 200, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 180, 84, 600, 372);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.golden;
  ctx.font = `800 15px ${FONT}`;
  ctx.fillText('A R C A D E   S A L V A G E', FIELD.width / 2, 110);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText('STARLIGHT', FIELD.width / 2, 168);
  ctx.fillText('SALVAGE', FIELD.width / 2, 224);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `17px ${FONT}`;
  ctx.fillText('Fly into the glowing pods. Dodge the grey rocks.', FIELD.width / 2, 274);
  ctx.fillText('Gold hides near the station core — where the rocks are thickest.', FIELD.width / 2, 300);
  ctx.fillStyle = COLORS.pod;
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText('MOUSE or WASD / ARROWS to fly  •  M to mute  •  P to pause', FIELD.width / 2, 338);
  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 20px ${FONT}`;
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', FIELD.width / 2, 380);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 416);
  }
  ctx.restore();
}

function drawOver(ctx, world, best) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 4, 10, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 230, 96, 500, 348);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.danger;
  ctx.font = `800 44px ${FONT}`;
  ctx.fillText('SIGNAL LOST', FIELD.width / 2, 142);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 198);
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 56px ${FONT}`;
  ctx.fillText(String(world.score), FIELD.width / 2, 254);
  ctx.fillStyle = COLORS.dim;
  ctx.font = `17px ${FONT}`;
  ctx.fillText(`Wave ${world.wave}  •  ${world.collected} pods salvaged`, FIELD.width / 2, 314);
  ctx.fillText(`Best  ${Math.max(best, world.score)}`, FIELD.width / 2, 340);
  const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = COLORS.text;
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 386);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.banner === null) return;
  const a = Math.min(1, world.banner.timer / 0.5, (1.6 - world.banner.timer) / 0.25 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.banner;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText(world.banner.text, FIELD.width / 2, 200);
  ctx.restore();
}

/** Draw one frame. `screen` is title, play or over; `thrusting` lights the flame. */
export function draw(ctx, world, screen, best, thrusting) {
  ctx.save();
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (world.shake > 0.3) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStars(ctx, world);
  drawCore(ctx, world);
  for (const pod of world.pods) drawPod(ctx, pod);
  for (const rock of world.debris) drawDebris(ctx, rock);
  drawParticles(ctx, world);
  if (screen !== SCREEN_OVER) drawShip(ctx, world.ship, thrusting && screen === SCREEN_PLAY);
  drawHud(ctx, world);
  drawBanner(ctx, world);
  ctx.restore();
  if (screen === SCREEN_TITLE) drawTitle(ctx, best);
  if (screen === SCREEN_OVER) drawOver(ctx, world, best);
}

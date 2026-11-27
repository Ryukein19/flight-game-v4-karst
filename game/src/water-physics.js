// water-physics.js — the bay's water: waves, the wake behind the hull,
// spray on touchdown, and the numbers a landing is judged by.
// One job: everything the water does, and how a landing scores.

export function waveHeight(x, z, time, rough) {
  // Two travelling swells plus chop; `rough` rises inside the squall.
  return (
    Math.sin(x * 0.021 + time * 1.15) * 0.55 +
    Math.sin(z * 0.017 - time * 0.9 + 1.3) * 0.45 +
    Math.sin((x + z) * 0.05 + time * 2.1) * 0.22
  ) * (0.5 + rough);
}

export function newParticles() { return []; }

// A spray burst: droplets that rise, slow, and fall back to the bay.
export function burstSpray(particles, x, y, z, count, power) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = (0.3 + Math.random() * 0.7) * power;
    particles.push({
      x, y: y + 0.4, z,
      vx: Math.cos(a) * sp * 0.7, vy: 2 + Math.random() * power * 0.9, vz: Math.sin(a) * sp * 0.7,
      life: 0.8 + Math.random() * 0.9, age: 0, size: 1.5 + Math.random() * 3,
    });
  }
}

export function stepParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.age += dt;
    if (p.age >= p.life || p.y < 0) { particles.splice(i, 1); continue; }
    p.vy -= 9.8 * dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  }
}

// The wake: a fading foam trail the hull leaves on the water. `trail` is an
// array of {x, z, age} the caller keeps; this appends and ages it.
export function stepWake(trail, plane, dt) {
  if (plane.onWater && plane.speed > 2) {
    trail.push({ x: plane.x, z: plane.z, age: 0 });
    if (trail.length > 90) trail.shift();
  }
  for (let i = trail.length - 1; i >= 0; i--) {
    trail[i].age += dt;
    if (trail[i].age > 5) trail.splice(i, 1);
  }
}

// Judge one touchdown. sink in m/s, align in degrees off the carrier
// heading, flare in radians of nose-up at touch, fuel in %. Returns
// graded parts. Speeds are jet speeds: a trap at 56–62 m/s is textbook.
export function gradeLanding(sink, align, flare, fuel, speed) {
  const sinkScore = sink <= 1.2 ? 100 : sink <= 2.5 ? 88 : sink <= 3.4 ? 70 : sink <= 5 ? 45 : 20;
  const alignScore = align <= 4 ? 100 : align <= 9 ? 85 : align <= 16 ? 65 : align <= 28 ? 40 : 15;
  const flareScore = flare >= 0.06 && flare <= 0.22 ? 100 : flare >= 0.02 ? 78 : flare >= -0.02 ? 55 : 25;
  const fuelScore = fuel >= 25 ? 100 : fuel >= 12 ? 80 : fuel >= 5 ? 55 : 25;
  const speedScore = speed <= 62 ? 100 : speed <= 72 ? 75 : 45;
  const total = Math.round(
    sinkScore * 0.3 + alignScore * 0.25 + flareScore * 0.2 + fuelScore * 0.15 + speedScore * 0.1,
  );
  const verdict =
    total >= 88 ? 'TEXTBOOK — caught the wire, greased it on' :
    total >= 70 ? 'SOLID — a working trap, the hook held' :
    total >= 50 ? 'ROUGH — she trapped, but the airframe felt it' :
    'HARD — the Viper will need the hangar';
  return { sinkScore, alignScore, flareScore, fuelScore, speedScore, total, verdict };
}

// Words for how a landing read, for the debrief panel.
export function landingWords(g) {
  return [
    ['SINK RATE', `${g.sinkScore} / 100`],
    ['ALIGNMENT', `${g.alignScore} / 100`],
    ['FLARE', `${g.flareScore} / 100`],
    ['FUEL LEFT', `${g.fuelScore} / 100`],
    ['TOUCHDOWN SPEED', `${g.speedScore} / 100`],
  ];
}

// ---------------------------------------------------------------------------
// Drawing the water's motion: wake foam and spray, in the world projection
// ---------------------------------------------------------------------------

import { project } from './karst-terrain.js';

export function drawWake(ctx, cam, camPos, heading, pitch, roll, trail) {
  for (const t of trail) {
    const p = project(cam, camPos, heading, pitch, roll, { x: t.x, y: 0.3, z: t.z });
    if (!p) continue;
    const alpha = Math.max(0, 0.5 - t.age * 0.1);
    const w = Math.max(2, 9 * p.scale * (1 + t.age * 0.35));
    ctx.fillStyle = `rgba(235,250,244,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w, w * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawSpray(ctx, cam, camPos, heading, pitch, roll, particles) {
  for (const p of particles) {
    const s = project(cam, camPos, heading, pitch, roll, p);
    if (!s) continue;
    const alpha = Math.max(0, 1 - p.age / p.life);
    const r = Math.max(1, p.size * s.scale * 0.8);
    ctx.fillStyle = `rgba(225,245,240,${(alpha * 0.9).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// A soft white ring where the hull meets the water while floating.
export function drawFloatRing(ctx, cam, camPos, heading, pitch, roll, plane, time) {
  if (!plane.onWater) return;
  const p = project(cam, camPos, heading, pitch, roll, { x: plane.x, y: 0.4, z: plane.z });
  if (!p) return;
  const r = Math.max(4, 26 * p.scale * (1 + Math.sin(time * 2) * 0.08));
  ctx.strokeStyle = 'rgba(235,250,244,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

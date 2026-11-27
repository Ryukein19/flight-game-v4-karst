// weather-squall.js — the bay's weather: dawn, the squall, and the night.
// One job: the palette the whole scene paints with, the rain, the wind,
// and whether the plane is inside the weather that wants to hurt it.

import { project as projectFrom } from './karst-terrain.js';

export const PALETTES = {
  dawn: {
    skyTop: '#2e5f8a', skyMid: '#e8a56b', skyLow: '#ffd9a0',
    sun: '#ffcf7a', sunGlow: 'rgba(255,180,90,0.55)', cloud: 'rgba(255,225,190,0.5)',
    waterTop: '#2a8a7a', waterMid: '#17705f', waterDeep: '#0b3f3a',
    mist: 'rgba(230,240,235,0.35)',
    karstSun: '#c99a63', karstShade: '#5e6b58', karstCap: '#3f6b3a',
  },
  squall: {
    skyTop: '#3a4550', skyMid: '#6b7280', skyLow: '#9aa0a8',
    sun: '#d8d0c0', sunGlow: 'rgba(200,200,190,0.25)', cloud: 'rgba(60,66,74,0.85)',
    waterTop: '#2a5a58', waterMid: '#1d4a48', waterDeep: '#0d2f2e',
    mist: 'rgba(200,210,205,0.45)',
    karstSun: '#7a7268', karstShade: '#4a4f4c', karstCap: '#2f5230',
  },
  night: {
    skyTop: '#060d24', skyMid: '#12224a', skyLow: '#2a3f66',
    sun: '#e8ecff', sunGlow: 'rgba(180,200,255,0.28)', cloud: 'rgba(40,56,96,0.6)',
    waterTop: '#14283e', waterMid: '#0e1e30', waterDeep: '#060f1c',
    mist: 'rgba(150,170,200,0.22)',
    karstSun: '#4a5468', karstShade: '#232c40', karstCap: '#1d3320',
  },
};

export function newWeather(mode) {
  return {
    mode, // 'dawn' | 'squall' | 'night'
    windKnots: mode === 'squall' ? 24 : mode === 'night' ? 8 : 6,
    windDir: 0.5, // radians, blowing from the north-east
    rain: mode === 'squall' ? 1 : 0,
    lightning: 0,
    time: 0,
  };
}

// Is the plane inside the squall cell? The cell is centred on the boat.
export function inSquall(weather, world, plane) {
  if (weather.mode !== 'squall') return false;
  const dx = plane.x - world.squall.x, dz = plane.z - world.squall.z;
  return dx * dx + dz * dz < world.squall.radius * world.squall.radius;
}

// Wind pushes the nose and the hull; returns the drift in m/s.
export function windDrift(weather, plane, dt) {
  const w = weather.windKnots * 0.514;
  const wx = Math.sin(weather.windDir) * w, wz = Math.cos(weather.windDir) * w;
  const exposure = plane.onWater ? 0.35 : 0.12;
  plane.x += wx * exposure * dt;
  plane.z += wz * exposure * dt;
  return { wx, wz };
}

export function stepWeather(weather, dt, plane, world) {
  weather.time += dt;
  if (weather.mode === 'squall' && Math.random() < dt * 0.12) {
    weather.lightning = 1; // a flash the rain draws with
  }
  if (weather.lightning > 0) weather.lightning = Math.max(0, weather.lightning - dt * 2.5);
}

// The sun's direction for the dawn sky: low in the east, ahead-left of the
// northbound route so the karsts catch warm light on their faces.
export function sunDirection(mode) {
  if (mode === 'night') return { heading: 0.6, pitch: 0.5, x: 2400, y: 900, z: -4200 };
  if (mode === 'squall') return { heading: 0.6, pitch: 0.35, x: 2400, y: 700, z: -4200 };
  return { heading: 0.6, pitch: 0.12, x: 2600, y: 260, z: -4200 };
}

// ---------------------------------------------------------------------------
// Rain, lightning, stars, and the landing-light cone
// ---------------------------------------------------------------------------

// Rain streaks across the screen; heavier inside the squall cell.
export function drawRain(ctx, w, h, weather, inside, time) {
  const density = weather.mode === 'squall' ? (inside ? 260 : 120) : 0;
  if (density === 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(200,220,235,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < density; i++) {
    const x = (i * 137.5 + time * 620) % (w + 40) - 20;
    const y = (i * 89.3 + time * 900) % (h + 40) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 26);
  }
  ctx.stroke();
  ctx.restore();
  // Lightning flash washes the scene for a frame.
  if (weather.lightning > 0.05) {
    ctx.fillStyle = `rgba(210,225,255,${(weather.lightning * 0.16).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
  }
}

// Stars for the night medevac — only the night sky gets them.
export function drawStars(ctx, w, h, time) {
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = (i * 173.3) % w;
    const y = (i * 97.7) % (h * 0.42);
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 0.7 + i));
    ctx.fillStyle = `rgba(230,238,255,${tw.toFixed(2)})`;
    ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
  }
  ctx.restore();
}

// The landing-light cone: a warm wedge of light on the water ahead.
export function drawLandingLight(ctx, cam, camPos, heading, pitch, roll, plane, on) {
  if (!on || plane.onWater) return;
  const fx = Math.sin(heading), fz = -Math.cos(heading);
  const spots = [];
  for (let d = 40; d <= 320; d += 40) {
    const p = { x: plane.x + fx * d, y: 0.5, z: plane.z + fz * d };
    const s = projectFrom(cam, camPos, heading, pitch, roll, p);
    if (s) spots.push({ s, d });
  }
  if (spots.length < 2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const { s, d } of spots) {
    // Capped pools of light, not a flood: at close range the raw radius
    // would paint the whole lower half of the frame yellow.
    const r = Math.min(64, Math.max(6, 13 * s.scale * (1 + d / 220)));
    const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, r);
    g.addColorStop(0, 'rgba(255,230,160,0.34)');
    g.addColorStop(1, 'rgba(255,230,160,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

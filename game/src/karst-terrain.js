// karst-terrain.js — Ha Long Bay: karst towers, floating villages, the lit
// carrier deck, the ring route, and the pinhole camera that projects the
// whole 3D bay onto the 2D canvas. One job: the world and how it is seen.
// World axes: x east, y up (metres, water is y = 0), z south (so flying
// north means z decreases). Heading 0 = due north (-z).

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// World generation (seeded, so every run of the bay is the same bay)
// ---------------------------------------------------------------------------

export function buildWorld() {
  const rng = mulberry32(20261126);
  const karsts = [];
  // A winding canyon route north, from the start lagoon to the carrier.
  const route = [
    { x: 0, z: 700, y: 70 }, { x: -160, z: 260, y: 80 }, { x: 120, z: -180, y: 65 },
    { x: -220, z: -620, y: 85 }, { x: 180, z: -1060, y: 70 }, { x: -140, z: -1500, y: 90 },
    { x: 160, z: -1960, y: 75 }, { x: 0, z: -2420, y: 70 },
  ];
  // Karst towers: keep the route corridor clear, pack the rest of the bay.
  // The corridor is checked against every route SEGMENT, not just the
  // waypoints — the pilot cuts corners between rings.
  function distToSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax, dz = bz - az;
    const len2 = dx * dx + dz * dz;
    let t = len2 ? ((px - ax) * dx + (pz - az) * dz) / len2 : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = ax + t * dx, cz = az + t * dz;
    return Math.hypot(px - cx, pz - cz);
  }
  // Also clear the carrier approach (route end → carrier), the rescue leg
  // (squall entry → SOS boat), and the intruder drone's patrol leg: the
  // pilot flies those too, and the drone must not fly through rock.
  const extraCorridors = [[0, -2420, 0, -2920], [620, -380, 980, -880], [-900, -700, 900, -2300]];
  for (let i = 0; i < 90; i++) {
    const x = (rng() - 0.5) * 5200;
    const z = 1300 - rng() * 4600;
    let clear = true;
    for (let s = 0; s < route.length - 1; s++) {
      if (distToSegment(x, z, route[s].x, route[s].z, route[s + 1].x, route[s + 1].z) < 420) { clear = false; break; } // 420 m: the pilot's turn arcs swing that wide
    }
    if (clear) {
      for (const [ax, az, bx, bz] of extraCorridors) {
        if (distToSegment(x, z, ax, az, bx, bz) < 170) { clear = false; break; }
      }
    }
    if (x * x + (z + 2900) * (z + 2900) < 400 * 400) clear = false; // carrier clearing — go-arounds must not find rock
    if (!clear) continue;
    const h = 70 + rng() * 170;
    karsts.push({
      x, z, h, r: 34 + rng() * 62, lean: (rng() - 0.5) * 26,
      seed: rng() * 1000, shade: 0.75 + rng() * 0.45, cap: rng(),
    });
  }
  // A few hero towers flanking the route, tall enough to read at thumbnail size.
  // They stand 480–520 m off the route: the 180-degree turn back south
  // after ring 8 swings 300 m wide, and heroes at 330 m sat in the swing.
  const heroes = [
    { x: -500, z: -80, h: 265, r: 115 }, { x: 510, z: -420, h: 240, r: 108 },
    { x: -490, z: -1180, h: 280, r: 120 }, { x: 500, z: -1700, h: 255, r: 112 },
    { x: -480, z: -2150, h: 270, r: 116 }, { x: 490, z: -2600, h: 230, r: 106 },
  ];
  for (const hh of heroes) karsts.push({ ...hh, lean: 0, seed: hh.x, shade: 1, cap: 0.7 });
  // Near-field towers just outside the corridor: the pilot threads between them.
  // They sit 380–520 m off the route — the autopilot's turn arcs swing wide,
  // and a tower at 230 m is on the arc, not beside it.
  for (let i = 0; i < 12; i++) {
    const seg = route[Math.floor(rng() * (route.length - 1))];
    const side = rng() > 0.5 ? 1 : -1;
    const along = rng();
    const bx = seg.x + (route[route.indexOf(seg) + 1].x - seg.x) * along;
    const bz = seg.z + (route[route.indexOf(seg) + 1].z - seg.z) * along;
    karsts.push({
      x: bx + side * (500 + rng() * 140), z: bz + (rng() - 0.5) * 120, // 500–640 m off the route: outside the turn arcs
      h: 150 + rng() * 110, r: 55 + rng() * 45, lean: (rng() - 0.5) * 20,
      seed: rng() * 1000, shade: 0.8 + rng() * 0.4, cap: rng(),
    });
  }

  // The villages sit in open water 200 m off the route — inside the cleared
  // corridor, and well clear of the hero towers that flank the route at
  // 330 m. A village next to a hero tower means the mail descent flies
  // straight into stone.
  const villages = [
    { name: 'CUA VAN', x: 210, z: -560, boats: 9, delivered: false },
    { name: 'VUNG VIENG', x: -210, z: -1330, boats: 11, delivered: false },
    { name: 'CONG DAM', x: 200, z: -2130, boats: 8, delivered: false },
  ];
  const rings = route.map((r, i) => ({
    x: r.x, z: r.z, y: r.y, radius: 20, index: i, passed: false,
  }));
  // The carrier: a lit deck at the north end of the route, aligned
  // north-south (heading 0) so the final runs straight up the deck.
  // deckY is the deck height above the water; the trap point is the deck
  // centre. Length 240 m gives the pilot a real deck to hit, not a dot.
  const carrier = { x: 0, z: -2920, heading: 0, length: 240, width: 46, deckY: 4, name: 'HA LONG CARRIER' };
  const boat = { x: 980, z: -880, heading: 0.6, distress: true };
  const squall = { x: 980, z: -880, radius: 520 };
  // The intruder drone: an unidentified contact crossing the bay on a
  // straight patrol leg, 45 m/s at 60 m. She ping-pongs the leg — the
  // intercept is a chase, not a waypoint.
  const drone = {
    x: -900, z: -700, y: 60,
    ax: -900, az: -700, bx: 900, bz: -2300,
    vx: 33.6, vz: -29.9, speed: 45,
  };
  return { karsts, villages, rings, carrier, boat, squall, route, drone };
}

// ---------------------------------------------------------------------------
// Camera + projection
// ---------------------------------------------------------------------------

export function makeCamera(width, height) {
  return {
    width, height,
    fov: (68 * Math.PI) / 180,
    get focal() { return (this.height / 2) / Math.tan(this.fov / 2); },
  };
}

// Camera basis from heading (yaw), pitch and roll. Returns screen coords for
// a world point, or null when the point is behind the camera.
export function project(cam, camPos, heading, pitch, roll, p) {
  const dx = p.x - camPos.x, dy = p.y - camPos.y, dz = p.z - camPos.z;
  const ch = Math.cos(heading), sh = Math.sin(heading);
  // Forward is (sin h, 0, -cos h); right is (cos h, 0, sin h).
  let fx = dx * sh - dz * ch;
  let rx = dx * ch + dz * sh;
  let uy = dy;
  // Pitch: rotate forward/up around the right axis.
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f2 = fx * cp - uy * sp;
  const u2 = fx * sp + uy * cp;
  fx = f2; uy = u2;
  // Roll: rotate right/up around the forward axis.
  const cr = Math.cos(roll), sr = Math.sin(roll);
  const r2 = rx * cr - uy * sr;
  const u3 = rx * sr + uy * cr;
  rx = r2; uy = u3;
  if (fx < 2) return null; // behind or too close to the lens
  const f = cam.focal;
  return {
    x: cam.width / 2 + (rx / fx) * f,
    y: cam.height / 2 - (uy / fx) * f,
    depth: fx,
    scale: f / fx,
  };
}

// Where on screen does the horizon sit for this camera pitch/roll?
export function horizonY(cam, pitch, roll) {
  const p = project(cam, { x: 0, y: 0, z: 0 }, 0, pitch, roll, { x: 0, y: 0, z: -10000 });
  return p ? p.y : cam.height * 0.42;
}

// ---------------------------------------------------------------------------
// Sky, water and the bay itself, drawn far to near
// ---------------------------------------------------------------------------

export function drawSky(ctx, cam, pal, time, sunDir) {
  const g = ctx.createLinearGradient(0, 0, 0, cam.height * 0.62);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.55, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cam.width, cam.height * 0.62 + 2);
  // Low dawn sun with a warm halo, placed by the sun direction.
  const sun = project(cam, { x: 0, y: 0, z: 0 }, sunDir.heading, sunDir.pitch, 0,
    { x: sunDir.x, y: sunDir.y, z: sunDir.z });
  if (sun && sun.x > -200 && sun.x < cam.width + 200 && sun.y > -100) {
    const halo = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
    halo.addColorStop(0, pal.sunGlow); halo.addColorStop(1, 'rgba(255,180,90,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
    ctx.fillStyle = pal.sun;
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,220,0.9)';
    ctx.beginPath(); ctx.arc(sun.x, sun.y, 17, 0, Math.PI * 2); ctx.fill();
  }
  // Slow dawn cloud bands.
  ctx.fillStyle = pal.cloud;
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 397 + time * (6 + i * 2)) % (cam.width + 320)) - 160;
    const cy = 46 + i * 26 + Math.sin(i * 2.7) * 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 120 + (i % 3) * 42, 9 + (i % 2) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWater(ctx, cam, pal, hy, time, sunX) {
  const g = ctx.createLinearGradient(0, hy, 0, cam.height);
  g.addColorStop(0, pal.waterTop); g.addColorStop(0.5, pal.waterMid); g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, hy, cam.width, cam.height - hy);
  // Sun glitter: a shimmering column under the sun.
  if (sunX !== null) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 46; i++) {
      const yy = hy + 8 + ((i * 53 + time * 30) % (cam.height - hy - 10));
      const spread = 14 + (yy - hy) * 0.55;
      const xx = sunX + Math.sin(i * 12.9898) * spread;
      const w = 6 + (yy - hy) * 0.12;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,220,150,0.55)' : 'rgba(190,240,225,0.35)';
      ctx.fillRect(xx - w / 2, yy, w, 2.2);
    }
    ctx.restore();
  }
  // Slow travelling wave lines.
  ctx.strokeStyle = 'rgba(220,245,235,0.17)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) {
    const yy = hy + 30 + i * ((cam.height - hy) / 9);
    ctx.beginPath();
    for (let x = 0; x <= cam.width; x += 42) {
      const yo = Math.sin(x * 0.012 + time * 0.9 + i * 1.7) * 3;
      if (x === 0) ctx.moveTo(x, yy + yo); else ctx.lineTo(x, yy + yo);
    }
    ctx.stroke();
  }
}

// One limestone tower: tapered, two sun/shade faces, a green cap, mist at
// the waterline. `facing` is the camera heading so the lit face turns right.
function drawKarstTower(ctx, cam, camPos, heading, pitch, roll, t, pal) {
  const base = project(cam, camPos, heading, pitch, roll, { x: t.x, y: 0, z: t.z });
  const top = project(cam, camPos, heading, pitch, roll, { x: t.x + t.lean, y: t.h, z: t.z });
  if (!base || !top) return;
  const wBase = Math.max(3, t.r * base.scale);
  const wTop = Math.max(2, t.r * 0.42 * top.scale);
  const hPx = base.y - top.y;
  if (hPx < 4) return;
  // Distance fade: far towers melt a little into the haze so the bay reads
  // deeper; near towers stay solid.
  const fade = Math.max(0.55, Math.min(1, 1.35 - base.depth / 2200));
  ctx.save();
  ctx.globalAlpha = fade;
  // Irregular silhouette: the tower narrows in bands, each band jittered by
  // the tower's seed so no two karsts share an outline.
  const bands = 5;
  const left = [], right = [];
  for (let i = 0; i <= bands; i++) {
    const f = i / bands; // 0 = base, 1 = summit
    const w = wBase + (wTop - wBase) * Math.pow(f, 0.8);
    const jx = Math.sin(t.seed + i * 2.4) * w * 0.14;
    const jy = top.y + hPx * (1 - f);
    left.push([top.x - w + jx, jy]);
    right.push([top.x + w + jx, jy]);
  }
  const mistH = Math.max(4, 26 * base.scale);
  // Waterline mist.
  ctx.fillStyle = pal.mist;
  ctx.beginPath();
  ctx.ellipse(base.x, base.y - mistH * 0.3, wBase * 1.15, mistH * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shadow face (left) then sunlit face (right): dawn sun from the east.
  // The split runs down the tower's centre with a slight lean.
  const mid = left.map(([x, y], i) => [x + (right[i][0] - x) * 0.52, y]);
  ctx.fillStyle = pal.karstShade;
  ctx.beginPath();
  ctx.moveTo(left[0][0], left[0][1]);
  for (const [x, y] of left) ctx.lineTo(x, y);
  for (let i = mid.length - 1; i >= 0; i--) ctx.lineTo(mid[i][0], mid[i][1]);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = pal.karstSun;
  ctx.beginPath();
  ctx.moveTo(mid[0][0], mid[0][1]);
  for (const [x, y] of mid) ctx.lineTo(x, y);
  for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fill();
  // Vertical rain-streaks down the sunlit face for rock texture.
  ctx.strokeStyle = 'rgba(60,45,25,0.20)';
  ctx.lineWidth = Math.max(1, wBase * 0.03);
  for (let i = 0; i < 4; i++) {
    const fx = 0.58 + i * 0.09;
    const x0 = top.x + (wBase * fx - wBase * 0.5) * 0.4;
    ctx.beginPath();
    ctx.moveTo(top.x + (right[0][0] - top.x) * fx * 0.9, base.y - hPx * 0.92);
    ctx.quadraticCurveTo(top.x + (right[2][0] - top.x) * fx, base.y - hPx * 0.5, top.x + (right[4][0] - top.x) * fx * 0.85, base.y - hPx * 0.06);
    ctx.stroke();
  }
  // Bushy green jungle cap on the summit, domed not flat.
  ctx.fillStyle = pal.karstCap;
  ctx.beginPath();
  ctx.moveTo(top.x - wTop * 1.08, top.y + 4);
  ctx.quadraticCurveTo(top.x - wTop * 0.7, top.y - Math.max(5, wTop * 0.75), top.x - wTop * 0.15, top.y - Math.max(3, wTop * 0.35));
  ctx.quadraticCurveTo(top.x + wTop * 0.3, top.y - Math.max(6, wTop * 0.85), top.x + wTop * 0.8, top.y - Math.max(3, wTop * 0.4));
  ctx.quadraticCurveTo(top.x + wTop * 1.08, top.y + 2, top.x + wTop * 1.08, top.y + 4);
  ctx.quadraticCurveTo(top.x, top.y + Math.max(5, wTop * 0.5), top.x - wTop * 1.08, top.y + 4);
  ctx.fill();
  // A darker cliff band for depth.
  ctx.fillStyle = 'rgba(40,52,44,0.22)';
  ctx.beginPath();
  ctx.moveTo(left[1][0], left[1][1]);
  ctx.lineTo(right[1][0], right[1][1]);
  ctx.lineTo(right[2][0], right[2][1]);
  ctx.lineTo(left[2][0], left[2][1]);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// A hazy ridge of far karsts on the horizon, so the bay reads as a bay
// even before the near towers swing into view. Parallaxed by heading.
export function drawFarRidge(ctx, cam, hy, heading, pal, time) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = pal.karstShade;
  ctx.beginPath();
  ctx.moveTo(0, hy + 2);
  const off = heading * 900 + time * 2;
  for (let x = 0; x <= cam.width; x += 16) {
    const s = Math.sin((x + off) * 0.006) * 0.5 + Math.sin((x + off) * 0.013 + 2) * 0.32 + Math.sin((x + off) * 0.031 + 4) * 0.18;
    const peak = Math.max(0, s) * 88;
    ctx.lineTo(x, hy + 2 - peak);
  }
  ctx.lineTo(cam.width, hy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = pal.mist;
  ctx.fillRect(0, hy - 6, cam.width, 12);
  ctx.restore();
}

export function drawWorldObjects(ctx, cam, camPos, heading, pitch, roll, world, pal, plane, time, papiRedsValue) {
  // Collect drawables with a depth, paint far to near.
  const items = [];
  for (const t of world.karsts) {
    const dx = t.x - camPos.x, dz = t.z - camPos.z;
    const d = dx * dx + dz * dz;
    if (d < 2600 * 2600) items.push({ d, kind: 'karst', t });
  }
  for (const r of world.rings) {
    const dx = r.x - camPos.x, dz = r.z - camPos.z;
    items.push({ d: dx * dx + dz * dz, kind: 'ring', r });
  }
  for (const v of world.villages) {
    const dx = v.x - camPos.x, dz = v.z - camPos.z;
    items.push({ d: dx * dx + dz * dz, kind: 'village', v });
  }
  items.push({ d: (world.carrier.x - camPos.x) ** 2 + (world.carrier.z - camPos.z) ** 2, kind: 'carrier' });
  items.push({ d: (world.boat.x - camPos.x) ** 2 + (world.boat.z - camPos.z) ** 2, kind: 'boat' });
  if (world.drone) items.push({ d: (world.drone.x - camPos.x) ** 2 + (world.drone.z - camPos.z) ** 2, kind: 'drone' });
  items.sort((a, b) => b.d - a.d);
  const nextIdx = (world.rings.find((r) => !r.passed) || { index: -1 }).index;
  for (const it of items) {
    if (it.kind === 'karst') drawKarstTower(ctx, cam, camPos, heading, pitch, roll, it.t, pal);
    else if (it.kind === 'ring') drawRing(ctx, cam, camPos, heading, pitch, roll, it.r, pal, nextIdx);
    else if (it.kind === 'village') drawVillage(ctx, cam, camPos, heading, pitch, roll, it.v, pal, time);
    else if (it.kind === 'carrier') drawCarrier(ctx, cam, camPos, heading, pitch, roll, world.carrier, pal, plane, time, papiRedsValue);
    else if (it.kind === 'drone') drawDrone(ctx, cam, camPos, heading, pitch, roll, world.drone, time);
    else drawBoat(ctx, cam, camPos, heading, pitch, roll, world.boat, pal, time);
  }
}

// The intruder drone: a small dark delta dart with a blinking red eye,
// big enough to find at 500 m, small enough to be a chase, not a
// dogfight. A label names her only when she is near enough to read.
function drawDrone(ctx, cam, camPos, heading, pitch, roll, drone, time) {
  const c = project(cam, camPos, heading, pitch, roll, { x: drone.x, y: drone.y, z: drone.z });
  if (!c || c.depth < 20) return;
  const s = c.scale;
  const w = Math.max(5, 26 * s), h = Math.max(4, 18 * s);
  // Delta dart: nose, swept wings, tail. Dark slate with an orange edge
  // so she reads against the dawn sky and the teal water.
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.fillStyle = '#232c38';
  ctx.beginPath();
  ctx.moveTo(0, -h);
  ctx.lineTo(w, h * 0.6);
  ctx.lineTo(w * 0.25, h * 0.3);
  ctx.lineTo(-w * 0.25, h * 0.3);
  ctx.lineTo(-w, h * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#e86a1e';
  ctx.lineWidth = Math.max(1, 1.6 * s);
  ctx.beginPath();
  ctx.moveTo(0, -h); ctx.lineTo(w, h * 0.6); ctx.lineTo(-w, h * 0.6);
  ctx.closePath(); ctx.stroke();
  // Blinking red eye — the contact the pilot is chasing.
  if (Math.sin(time * 5) > 0) {
    ctx.fillStyle = '#ff4a3a';
    ctx.shadowColor = '#ff4a3a'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(2, 4 * s), 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  if (c.depth < 1600) {
    ctx.fillStyle = 'rgba(10,20,18,0.66)';
    ctx.font = `700 ${Math.max(12, Math.min(18, 260 * s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('INTRUDER', 0, -h - 12);
  }
  ctx.restore();
}

function drawRing(ctx, cam, camPos, heading, pitch, roll, ring, pal, nextIdx) {
  const pts = [];
  for (let i = 0; i <= 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const p = project(cam, camPos, heading, pitch, roll, {
      x: ring.x + Math.cos(a) * ring.radius,
      y: ring.y + Math.sin(a) * ring.radius,
      z: ring.z,
    });
    if (p) pts.push(p);
  }
  if (pts.length < 8) return;
  const c = project(cam, camPos, heading, pitch, roll, ring);
  ctx.save();
  // Far rings fade into the haze so the next one reads first.
  const fade = c ? Math.max(0.35, Math.min(1, 900 / c.depth)) : 1;
  ctx.globalAlpha = fade;
  ctx.lineJoin = 'round';
  ctx.shadowBlur = 18;
  ctx.shadowColor = ring.passed ? 'rgba(90,255,150,0.9)' : 'rgba(255,170,40,0.95)';
  ctx.strokeStyle = ring.passed ? 'rgba(120,255,170,0.95)' : 'rgba(255,190,60,0.98)';
  ctx.lineWidth = Math.max(2.5, 5 * (c ? c.scale : 0.02));
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.closePath(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = Math.max(1, 1.6 * (c ? c.scale : 0.02));
  ctx.stroke();
  if (c && !ring.passed && ring.index === nextIdx) {
    // Only the next ring carries a label — the rest would pile up on each other.
    ctx.fillStyle = 'rgba(20,16,8,0.72)';
    const label = `RING ${ring.index + 1}/8`;
    ctx.font = `700 ${Math.max(13, Math.min(22, 340 * c.scale))}px system-ui, sans-serif`;
    const w = ctx.measureText(label).width;
    ctx.fillRect(c.x - w / 2 - 8, c.y - 34 * c.scale - 22, w + 16, 24);
    ctx.fillStyle = '#ffd76a';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, c.x, c.y - 34 * c.scale - 10);
  }
  ctx.restore();
}

function drawVillage(ctx, cam, camPos, heading, pitch, roll, v, pal, time) {
  const c = project(cam, camPos, heading, pitch, roll, { x: v.x, y: 2, z: v.z });
  if (!c || c.depth < 30) return;
  const s = c.scale;
  for (let i = 0; i < v.boats; i++) {
    const a = (i / v.boats) * Math.PI * 2;
    const bx = v.x + Math.cos(a) * 42, bz = v.z + Math.sin(a) * 30;
    const bob = Math.sin(time * 1.1 + i * 2.2) * 1.2;
    const p = project(cam, camPos, heading, pitch, roll, { x: bx, y: 2 + bob, z: bz });
    if (!p) continue;
    const w = Math.max(4, 16 * p.scale), h = Math.max(3, 9 * p.scale);
    ctx.fillStyle = '#5a3d28';
    ctx.fillRect(p.x - w / 2, p.y - h / 2, w, h);
    ctx.fillStyle = i % 2 ? '#c65a2e' : '#2e6b62';
    ctx.beginPath();
    ctx.moveTo(p.x - w / 2, p.y - h / 2);
    ctx.lineTo(p.x, p.y - h * 1.7);
    ctx.lineTo(p.x + w / 2, p.y - h / 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,205,110,0.95)';
    ctx.beginPath(); ctx.arc(p.x, p.y - h * 0.4, Math.max(1.2, 2.2 * p.scale), 0, Math.PI * 2); ctx.fill();
  }
  if (c.depth < 1400) {
    ctx.fillStyle = 'rgba(10,20,18,0.66)';
    ctx.font = `700 ${Math.max(13, Math.min(20, 300 * s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(v.name + (v.delivered ? '  ✓ CHECKPOINT' : ''), c.x, c.y - 46 * s);
  }
}

// How many of the four PAPI lights show red for this approach: the
// glidepath read, shared by the carrier lights and the HUD mini-array.
// The glide is measured to the deck centre (the trap point) from the
// deck height — a jet on the 3-degree slope reads 2 red / 2 white.
// `reds` may be passed in pre-computed (frozen on final) so the deck
// shows the approach read even after the trap.
export function papiReds(plane, carrier) {
  const dx = plane.x - carrier.x, dz = plane.z - carrier.z;
  const dist = Math.hypot(dx, dz);
  const glide = dist > 40 ? Math.atan2(plane.y - carrier.deckY, dist) : 0;
  const ideal = 0.055; // ~3.1 degrees
  if (glide > ideal + 0.02) return 0;
  if (glide > ideal + 0.008) return 1;
  if (glide < ideal - 0.02) return 4;
  if (glide < ideal - 0.008) return 3;
  return 2;
}

// The carrier: a long lit deck on the water, drawn in perspective —
// near end wide, far end narrow — with an island, arrestor wires, deck
// edge lights and the PAPI. The deck is the landing target, so it reads
// from far away: the trapezoid and the lit edge carry it.
function drawCarrier(ctx, cam, camPos, heading, pitch, roll, carrier, pal, plane, time, redsValue) {
  const cy = carrier.deckY, hw = carrier.width / 2, hl = carrier.length / 2;
  // Deck corners, near (south, +z) to far (north, -z).
  const nearL = project(cam, camPos, heading, pitch, roll, { x: carrier.x - hw, y: cy, z: carrier.z + hl });
  const nearR = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw, y: cy, z: carrier.z + hl });
  const farL = project(cam, camPos, heading, pitch, roll, { x: carrier.x - hw, y: cy, z: carrier.z - hl });
  const farR = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw, y: cy, z: carrier.z - hl });
  if (!nearL || !nearR || !farL || !farR) return;
  const depth = nearL.depth;
  // Hull in the water under the deck: a dark slab from the deck edge
  // down to the waterline, so the carrier floats instead of hovering.
  const hullL = project(cam, camPos, heading, pitch, roll, { x: carrier.x - hw, y: 0, z: carrier.z + hl });
  const hullR = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw, y: 0, z: carrier.z + hl });
  if (hullL && hullR) {
    ctx.fillStyle = '#232c38';
    ctx.beginPath();
    ctx.moveTo(nearL.x, nearL.y); ctx.lineTo(nearR.x, nearR.y);
    ctx.lineTo(hullR.x, hullR.y); ctx.lineTo(hullL.x, hullL.y);
    ctx.closePath(); ctx.fill();
    // Bow wake: white foam at the near end.
    ctx.fillStyle = 'rgba(235,250,244,0.4)';
    ctx.beginPath();
    ctx.ellipse((hullL.x + hullR.x) / 2, hullL.y + 4, Math.abs(hullR.x - hullL.x) * 0.7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Deck surface: grey trapezoid, darker at the far end for depth.
  const dg = ctx.createLinearGradient(nearL.x, nearL.y, farL.x, farL.y);
  dg.addColorStop(0, '#5a6673'); dg.addColorStop(1, '#3c4653');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.moveTo(nearL.x, nearL.y); ctx.lineTo(nearR.x, nearR.y);
  ctx.lineTo(farR.x, farR.y); ctx.lineTo(farL.x, farL.y);
  ctx.closePath(); ctx.fill();
  // Centreline dashes down the deck.
  ctx.strokeStyle = 'rgba(240,244,248,0.75)';
  ctx.lineWidth = Math.max(1.5, 2.5 * nearL.scale);
  for (let f = 0.08; f < 0.95; f += 0.14) {
    const a = project(cam, camPos, heading, pitch, roll, { x: carrier.x, y: cy + 0.1, z: carrier.z + hl - f * carrier.length });
    const b = project(cam, camPos, heading, pitch, roll, { x: carrier.x, y: cy + 0.1, z: carrier.z + hl - (f + 0.07) * carrier.length });
    if (!a || !b) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Deck edge lights: amber dots along both edges.
  ctx.fillStyle = '#ffb347';
  for (let f = 0; f <= 1; f += 0.1) {
    for (const side of [-1, 1]) {
      const p = project(cam, camPos, heading, pitch, roll, { x: carrier.x + side * hw, y: cy + 0.2, z: carrier.z + hl - f * carrier.length });
      if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, 2.6 * p.scale), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Arrestor wires: three lines across the deck near the stern (far end),
  // where the hook catches.
  ctx.strokeStyle = 'rgba(20,24,30,0.85)';
  ctx.lineWidth = Math.max(1.5, 2.2 * nearL.scale);
  for (const f of [0.72, 0.78, 0.84]) {
    const a = project(cam, camPos, heading, pitch, roll, { x: carrier.x - hw * 0.9, y: cy + 0.15, z: carrier.z + hl - f * carrier.length });
    const b = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw * 0.9, y: cy + 0.15, z: carrier.z + hl - f * carrier.length });
    if (!a || !b) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // Island superstructure on the starboard (right, +x) edge, mid-deck:
  // a grey block with a mast, a radar bar and a blinking light.
  const isl = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw, y: cy, z: carrier.z - 10 });
  const islTop = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw, y: cy + 26, z: carrier.z - 10 });
  if (isl && islTop) {
    const iw = Math.max(6, 26 * isl.scale), ih = isl.y - islTop.y;
    ctx.fillStyle = '#4a5563';
    ctx.fillRect(isl.x - iw * 0.3, islTop.y, iw, ih);
    ctx.fillStyle = '#39424e';
    ctx.fillRect(isl.x - iw * 0.3, islTop.y - Math.max(3, 8 * isl.scale), iw * 0.7, Math.max(3, 8 * isl.scale));
    // Mast + radar bar.
    ctx.strokeStyle = '#2c3440';
    ctx.lineWidth = Math.max(1.5, 2 * isl.scale);
    ctx.beginPath(); ctx.moveTo(isl.x, islTop.y - Math.max(3, 8 * isl.scale)); ctx.lineTo(isl.x, islTop.y - Math.max(6, 18 * isl.scale)); ctx.stroke();
    ctx.strokeStyle = '#8a97a8';
    ctx.beginPath(); ctx.moveTo(isl.x - iw * 0.4, islTop.y - Math.max(6, 18 * isl.scale)); ctx.lineTo(isl.x + iw * 0.4, islTop.y - Math.max(6, 18 * isl.scale)); ctx.stroke();
    const blink = Math.sin(time * 4) > 0;
    ctx.fillStyle = blink ? '#ff5a4a' : '#7a2a22';
    ctx.beginPath(); ctx.arc(isl.x, islTop.y - Math.max(6, 18 * isl.scale) - 3, Math.max(2, 3 * isl.scale), 0, Math.PI * 2); ctx.fill();
  }
  // PAPI: four large glowing quads on the deck's near-right edge — two
  // red / two white on the glidepath. `redsValue` is the frozen final
  // read when supplied, so the deck shows the approach read after the
  // trap instead of going all-red on the deck.
  const reds = typeof redsValue === 'number' ? redsValue : papiReds(plane, carrier);
  const papiBase = project(cam, camPos, heading, pitch, roll, { x: carrier.x + hw * 0.55, y: cy + 0.2, z: carrier.z + hl * 0.55 });
  if (papiBase) {
    const qw = Math.max(8, 14 * papiBase.scale), qh = Math.max(6, 11 * papiBase.scale);
    const step = Math.max(10, 18 * papiBase.scale);
    for (let i = 0; i < 4; i++) {
      const px = papiBase.x + i * step;
      const py = papiBase.y;
      ctx.fillStyle = i < reds ? '#ff3b30' : '#ffffff';
      ctx.shadowColor = i < reds ? '#ff3b30' : '#ffffff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + qw, py);
      ctx.lineTo(px + qw * 0.82, py + qh);
      ctx.lineTo(px + qw * 0.18, py + qh);
      ctx.closePath(); ctx.fill();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd76a';
    ctx.font = `700 ${Math.max(12, Math.min(16, 240 * papiBase.scale))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PAPI', papiBase.x + step * 1.5, papiBase.y - 10);
  }
  // The carrier's name reads at approach distance; far away it would
  // collide with the rings on screen.
  if (depth < 1800) {
    const nameP = project(cam, camPos, heading, pitch, roll, { x: carrier.x, y: cy + 2, z: carrier.z - hl * 0.4 });
    if (nameP) {
      ctx.fillStyle = 'rgba(10,20,18,0.66)';
      ctx.font = `700 ${Math.max(13, Math.min(20, 300 * nameP.scale))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('CV HA LONG — CARRIER', nameP.x, nameP.y - 24 * nameP.scale - 8);
    }
  }
}

export function drawBoat(ctx, cam, camPos, heading, pitch, roll, boat, pal, time) {
  // The dropped life raft, floating orange where it fell — twice the size
  // it was, with a bright rim, a strobe and a foam wake, so it reads at
  // a glance from the air.
  if (boat.raft) {
    const rp = project(cam, camPos, heading, pitch, roll, { x: boat.raft.x, y: 1.2, z: boat.raft.z });
    if (rp) {
      const rr = Math.max(8, 26 * rp.scale);
      // Foam wake trailing off behind the raft.
      ctx.fillStyle = 'rgba(235,250,244,0.5)';
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(rp.x - i * rr * 0.9, rp.y + i * rr * 0.28, rr * (0.55 - i * 0.1), rr * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff7a1e';
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ff5a1e';
      ctx.lineWidth = Math.max(2, 3 * rp.scale);
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rr * 0.45, 0, Math.PI * 2); ctx.fill();
      // Strobe: a white flash that pulses twice a second.
      if (Math.sin(time * 12) > 0.2) {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.arc(rp.x, rp.y, Math.max(2.5, rr * 0.22), 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
  }
  const bob = Math.sin(time * 1.6) * 1.6;
  const c = project(cam, camPos, heading, pitch, roll, { x: boat.x, y: 2 + bob, z: boat.z });
  if (!c) return;
  const s = c.scale;
  const w = Math.max(6, 26 * s), h = Math.max(4, 10 * s);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(Math.sin(time * 0.9) * 0.06);
  ctx.fillStyle = '#7a2e1e';
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w * 0.32, h); ctx.lineTo(-w * 0.32, h);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8e0c8';
  ctx.fillRect(-w * 0.2, -h * 1.1, w * 0.4, h * 1.1);
  // Distress flare, pulsing orange.
  const pulse = 0.55 + 0.45 * Math.sin(time * 5);
  ctx.fillStyle = `rgba(255,90,30,${pulse})`;
  ctx.shadowColor = '#ff5a1e'; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.arc(0, -h * 1.9, Math.max(2.5, 4 * s), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.shadowBlur = 0;
  if (c.depth < 1500) {
    ctx.fillStyle = 'rgba(10,20,18,0.7)';
    ctx.font = `700 ${Math.max(13, Math.min(20, 300 * s))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SOS — FISHING BOAT', c.x, c.y - 30 * s - 14);
  }
}

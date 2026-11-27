// aircraft-render.js — the KARST VIPER K-2, drawn to look built.
// One job: the aircraft itself — the original fighter jet in chase view,
// and the lit cockpit panel on V.
// An original design, not a copy of any real fighter and not a "V-xx"
// combat-template clone: swept wings, twin canted tails, twin nozzles
// with afterburner, canopy with glint, intakes, pylons with missiles,
// panel lines and rivets. Dark slate + orange + white, so she pops
// against the dawn sky and the teal water and reads at thumbnail size.

export function drawChaseAircraft(ctx, w, h, plane, time, light = false) {
  const cx = w / 2, cy = h * 0.71;
  const S = (Math.min(w, h) / 720) * 0.88; // the Viper sits lower and a touch
  // smaller than before (was 0.66 / 1.0), so the ring and the target ahead
  // clear her tail instead of hiding behind it — while she stays the
  // cover's hero and still reads at thumbnail size
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.30); // steadier in a bank (was 0.45)
  ctx.scale(S, S);

  // Soft drop shadow on the water below the jet — two stacked ellipses,
  // a darker core and a wide faint halo, so the edge melts into the bay.
  ctx.fillStyle = 'rgba(4,24,20,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 200, 130, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(4,24,20,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 200, 168, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Twin canted tails at the top: dark slate with orange tips, K-2 on
  // each. Two fins read as a strong H at thumbnail size and are the
  // Viper's signature — canted outward, not a single centre fin.
  for (const s of [-1, 1]) {
    const bx = s * 88; // fin base x
    ctx.fillStyle = '#39424e';
    ctx.beginPath();
    ctx.moveTo(bx - 16, -72);
    ctx.lineTo(bx + s * 10 - 14, -152);
    ctx.lineTo(bx + s * 10 + 14, -152);
    ctx.lineTo(bx + 16, -72);
    ctx.closePath(); ctx.fill();
    // Orange tip cap.
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.moveTo(bx + s * 10 - 14, -152);
    ctx.lineTo(bx + s * 10 + 14, -152);
    ctx.lineTo(bx + s * 10 + 10, -132);
    ctx.lineTo(bx + s * 10 - 10, -132);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,14,18,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 16, -72);
    ctx.lineTo(bx + s * 10 - 14, -152);
    ctx.lineTo(bx + s * 10 + 14, -152);
    ctx.lineTo(bx + 16, -72);
    ctx.closePath(); ctx.stroke();
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('K-2', bx + s * 10, -104);
  }
  // Horizontal stabilisers: small swept slabs at the tail, either side of
  // the fuselage, orange leading edge.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#39424e';
    ctx.beginPath();
    ctx.moveTo(s * 40, -58); ctx.lineTo(s * 128, -38); ctx.lineTo(s * 128, -24); ctx.lineTo(s * 40, -38);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e86a1e';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s * 40, -58); ctx.lineTo(s * 128, -38); ctx.stroke();
  }

  // Swept main wings: root forward at the fuselage, sweeping back and out
  // to pointed tips. A swept wing reads as a jet; a straight bar reads as
  // a toy. Root chord 40, tip chord 14, orange leading edge, orange tip
  // caps, dark slate top with a pale upper edge.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#39424e';
    ctx.beginPath();
    ctx.moveTo(s * 48, -98);
    ctx.lineTo(s * 272, -30);
    ctx.lineTo(s * 272, -14);
    ctx.lineTo(s * 48, -56);
    ctx.closePath(); ctx.fill();
    // Orange tip cap (last 18 px of the panel).
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.moveTo(s * 254, -34.4); ctx.lineTo(s * 272, -30); ctx.lineTo(s * 272, -14); ctx.lineTo(s * 254, -18.4);
    ctx.closePath(); ctx.fill();
    // Orange leading-edge stripe along the slanted top edge.
    ctx.strokeStyle = '#e86a1e';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(s * 48, -98); ctx.lineTo(s * 272, -30);
    ctx.stroke();
    // Pale upper edge so the wing reads as a slab with a leading edge.
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 48, -56); ctx.lineTo(s * 272, -14);
    ctx.stroke();
    // Panel outline.
    ctx.strokeStyle = 'rgba(10,14,18,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s * 48, -98);
    ctx.lineTo(s * 272, -30);
    ctx.lineTo(s * 272, -14);
    ctx.lineTo(s * 48, -56);
    ctx.closePath(); ctx.stroke();
    // Underwing pylon with a missile: a sleek dart under the wing,
    // grey body, orange tip, tiny fins — the detail that says fighter.
    drawPylonMissile(ctx, s * 150, -42, time);
  }

  // Fuselage: dark slate, orange spine, rivet lines, windows of panel.
  // Seen from behind, the fuselage is the vertical spine of the sprite:
  // canopy at the top (the nose), nozzles at the bottom (the tail).
  ctx.fillStyle = '#39424e';
  ctx.beginPath();
  ctx.moveTo(-50, -128);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 138, 0, 142);
  ctx.quadraticCurveTo(40, 138, 46, 96);
  ctx.quadraticCurveTo(58, -20, 50, -128);
  ctx.closePath(); ctx.fill();
  // Depth cues: a thin dark outline, a warm highlight along the spine
  // and a cool shade low on the belly, so the fuselage reads round.
  ctx.strokeStyle = 'rgba(10,14,18,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-50, -128);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 138, 0, 142);
  ctx.quadraticCurveTo(40, 138, 46, 96);
  ctx.quadraticCurveTo(58, -20, 50, -128);
  ctx.closePath(); ctx.stroke();
  const fg = ctx.createLinearGradient(-50, 0, 50, 0);
  fg.addColorStop(0, 'rgba(0,0,0,0.30)');
  fg.addColorStop(0.5, 'rgba(255,235,200,0.14)');
  fg.addColorStop(1, 'rgba(0,0,0,0.30)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-50, -128);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 138, 0, 142);
  ctx.quadraticCurveTo(40, 138, 46, 96);
  ctx.quadraticCurveTo(58, -20, 50, -128);
  ctx.closePath(); ctx.fill();
  // Orange spine stripe down the centre of the fuselage.
  ctx.fillStyle = '#e86a1e';
  ctx.beginPath();
  ctx.moveTo(-7, -128); ctx.lineTo(7, -128); ctx.lineTo(9, 118); ctx.lineTo(-9, 118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,235,200,0.35)';
  ctx.fillRect(-2, -128, 4, 246);
  // Rivet lines across the fuselage.
  ctx.strokeStyle = 'rgba(200,210,220,0.28)';
  ctx.lineWidth = 1.2;
  for (const yy of [-80, -40, 0, 40, 80]) {
    ctx.beginPath(); ctx.moveTo(-50, yy); ctx.quadraticCurveTo(0, yy + 6, 50, yy); ctx.stroke();
  }
  // Rivet dots along each frame line.
  ctx.fillStyle = 'rgba(200,210,220,0.35)';
  for (const yy of [-80, -40, 0, 40, 80]) {
    for (let xx = -44; xx <= 44; xx += 16) {
      ctx.beginPath(); ctx.arc(xx, yy + 3, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Longitudinal panel lines down the fuselage.
  ctx.strokeStyle = 'rgba(200,210,220,0.22)';
  ctx.lineWidth = 1;
  for (const xx of [-26, 26]) {
    ctx.beginPath(); ctx.moveTo(xx, -110); ctx.quadraticCurveTo(xx + (xx > 0 ? 4 : -4), 10, xx, 124); ctx.stroke();
  }
  // Canopy: the dark bubble on the nose with a centre divider and a
  // diagonal glint — the pilot sits under it, and it is the brightest
  // read on the jet's nose.
  ctx.fillStyle = '#101c2e';
  ctx.beginPath(); ctx.roundRect(-30, -142, 60, 44, 12); ctx.fill();
  ctx.fillStyle = 'rgba(160,210,235,0.5)';
  ctx.beginPath(); ctx.roundRect(-26, -138, 52, 12, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(16,28,46,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -142); ctx.lineTo(0, -98); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-24, -102); ctx.lineTo(-6, -138); ctx.stroke();
  ctx.strokeStyle = 'rgba(10,14,18,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-30, -142, 60, 44, 12); ctx.stroke();
  // Intakes: dark D-shaped openings on the fuselage flanks, with a light
  // lip — the air the engines breathe.
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#141a22';
    ctx.beginPath();
    ctx.ellipse(s * 46, -44, 12, 22, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,228,236,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(s * 46, -44, 12, 22, s * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(s * 46, -44, 6, 14, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  // Registration, painted low on the tail.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('K-2 • VIPER', 0, 108);

  // Twin nozzles at the tail, with afterburner flames. The flame length
  // follows the throttle and flickers — full burner is a long bright
  // tongue, cruise is a short glow. The flame is the jet's heartbeat.
  const burner = Math.max(0, (plane.throttle - 0.55) / 0.45); // 0 at cruise, 1 at full burner
  for (const s of [-1, 1]) {
    const nx = s * 26, ny = 138;
    // Nozzle ring.
    ctx.fillStyle = '#1c222c';
    ctx.beginPath(); ctx.arc(nx, ny, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a97a8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(nx, ny, 17, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = plane.throttle > 0.85 ? '#ff9a3c' : '#5a3a20';
    ctx.beginPath(); ctx.arc(nx, ny, 10, 0, Math.PI * 2); ctx.fill();
    // Afterburner flame: a teardrop below the nozzle, longer and
    // brighter with throttle, flickering with time.
    const flick = 1 + Math.sin(time * 31 + s * 2) * 0.12 + Math.sin(time * 47) * 0.08;
    const fl = (18 + plane.throttle * 52) * flick;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const fg2 = ctx.createLinearGradient(0, ny + 8, 0, ny + 8 + fl);
    fg2.addColorStop(0, 'rgba(255,240,200,0.95)');
    fg2.addColorStop(0.35, 'rgba(255,160,60,0.85)');
    fg2.addColorStop(0.75, 'rgba(255,90,30,0.45)');
    fg2.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = fg2;
    ctx.beginPath();
    ctx.moveTo(nx - 11, ny + 8);
    ctx.quadraticCurveTo(nx - 13, ny + 8 + fl * 0.55, nx, ny + 8 + fl);
    ctx.quadraticCurveTo(nx + 13, ny + 8 + fl * 0.55, nx + 11, ny + 8);
    ctx.closePath(); ctx.fill();
    // Blue core at the nozzle mouth.
    const cg = ctx.createLinearGradient(0, ny + 4, 0, ny + 8 + fl * 0.4);
    cg.addColorStop(0, 'rgba(180,220,255,0.9)');
    cg.addColorStop(1, 'rgba(180,220,255,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(nx - 6, ny + 4);
    ctx.quadraticCurveTo(nx - 7, ny + 8 + fl * 0.25, nx, ny + 8 + fl * 0.4);
    ctx.quadraticCurveTo(nx + 7, ny + 8 + fl * 0.25, nx + 6, ny + 4);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  // Arrestor hook: the carrier-landing story, hanging below the tail.
  ctx.strokeStyle = '#1c222c';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 142); ctx.lineTo(0, 168); ctx.lineTo(8, 176); ctx.stroke();
  ctx.strokeStyle = '#8a97a8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 142); ctx.lineTo(0, 168); ctx.lineTo(8, 176); ctx.stroke();

  // Navigation lights with glow halos at the wingtips, the blinking
  // beacon on the left tail fin, and the landing-light lens on the wing
  // centre — it glows only when the light is actually on (carrier
  // recovery, or F).
  for (const [lx, col] of [[-272, '#ff3b30'], [272, '#37e08a']]) {
    ctx.fillStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(lx, -22, 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(lx, -22, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = '#ff4a3a';
    ctx.shadowColor = '#ff4a3a'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(-78, -140, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Landing-light lens on the wing centre leading edge.
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath(); ctx.roundRect(-11, -104, 22, 9, 4); ctx.fill();
  ctx.fillStyle = light ? '#fff6cf' : '#c8d8de';
  ctx.beginPath(); ctx.roundRect(-8, -102, 16, 5, 2); ctx.fill();
  if (light) {
    const lg = ctx.createRadialGradient(0, -99, 2, 0, -99, 42);
    lg.addColorStop(0, 'rgba(255,246,207,0.85)');
    lg.addColorStop(1, 'rgba(255,246,207,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(0, -99, 42, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// One underwing pylon with a missile: a grey dart with an orange tip and
// tiny fins, hanging below the wing line.
function drawPylonMissile(ctx, x, y, time) {
  ctx.fillStyle = '#2c3440';
  ctx.fillRect(x - 4, y - 6, 8, 14);
  // Missile body.
  ctx.fillStyle = '#c8d2dc';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8); ctx.lineTo(x + 5, y + 8); ctx.lineTo(x + 5, y + 34); ctx.lineTo(x, y + 42); ctx.lineTo(x - 5, y + 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,14,18,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8); ctx.lineTo(x + 5, y + 8); ctx.lineTo(x + 5, y + 34); ctx.lineTo(x, y + 42); ctx.lineTo(x - 5, y + 34);
  ctx.closePath(); ctx.stroke();
  // Orange seeker tip.
  ctx.fillStyle = '#e86a1e';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 8); ctx.lineTo(x + 5, y + 8); ctx.lineTo(x, y + 16);
  ctx.closePath(); ctx.fill();
  // Tiny tail fins.
  ctx.fillStyle = '#8a97a8';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 30); ctx.lineTo(x - 11, y + 38); ctx.lineTo(x - 5, y + 38); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 5, y + 30); ctx.lineTo(x + 11, y + 38); ctx.lineTo(x + 5, y + 38); ctx.closePath(); ctx.fill();
}

// ---------------------------------------------------------------------------
// Cockpit view: the lit six-gauge panel under the windscreen
// ---------------------------------------------------------------------------

import { drawGauge } from './hud-instruments.js';
import { missionTarget, missionProgress } from './missions.js';

// Draws the instrument panel across the bottom of the screen. The world is
// already painted above it; the panel's top edge is the windscreen frame.
export function drawCockpitPanel(ctx, w, h, plane, mission, time, world) {
  const top = h * 0.58;
  // Panel body.
  const g = ctx.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, '#1a2420');
  g.addColorStop(0.12, '#101a16');
  g.addColorStop(1, '#0a100d');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, top + 26);
  ctx.quadraticCurveTo(w * 0.5, top - 26, w, top + 26);
  ctx.lineTo(w, h); ctx.lineTo(0, h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, top + 26);
  ctx.quadraticCurveTo(w * 0.5, top - 26, w, top + 26);
  ctx.stroke();
  // Windscreen pillars (two, at the quarters — a centre pillar would sit
  // exactly over the ring ahead).
  ctx.fillStyle = '#0d120f';
  ctx.fillRect(w * 0.24, 0, 14, top + 10);
  ctx.fillRect(w * 0.74, 0, 14, top + 10);

  // Six lit gauges in a row — jet gauges now: N1 fan speed, airspeed,
  // altitude, fuel, hydraulics, airframe.
  const gy = top + 86, gr = 44, gap = 108;
  const cx0 = w / 2 - gap * 2.5;
  const gauges = [
    ['N1', plane.throttle, { max: 100 }],
    ['AIRSPEED', plane.speed / 125, { max: 240 }],
    ['ALT', Math.min(1, plane.y / 320), { max: 1000 }],
    ['FUEL', plane.fuel / 100, { max: 100 }],
    ['HYD', 0.72, { max: 90 }],
    ['AIRFRAME', plane.damage / 100, { max: 100, red: 0.6 }],
  ];
  gauges.forEach(([label, frac, opts], i) => {
    drawGauge(ctx, cx0 + i * gap, gy, gr, label, frac, opts);
  });

  // Centre console: throttle quadrant and the mission line.
  ctx.fillStyle = '#0b1512';
  ctx.strokeStyle = 'rgba(150,220,200,0.4)';
  ctx.beginPath(); ctx.roundRect(w / 2 - 150, gy + 66, 300, 44, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`THR ${Math.round(plane.throttle * 100)}%  •  ${mission.shortName.toUpperCase()}`, w / 2, gy + 88);
  // Afterburner lamp: lit when the burner is in.
  if (plane.throttle > 0.85) {
    ctx.fillStyle = '#ff9a3c';
    ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(w / 2 + 168, gy + 88, 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('AB', w / 2 + 180, gy + 88);
  }
  // Kneeboard: two panels flanking the stick — a minimap on the left, the
  // active checklist on the right. The lower half of the panel was bare
  // black; now it works.
  drawKneeboard(ctx, w, plane, mission, world, time);
  // Centre stick, low at the bottom edge so it never covers the console line.
  ctx.strokeStyle = '#2c3a34';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(w / 2, h - 2); ctx.lineTo(w / 2, h - 52);
  ctx.stroke();
  ctx.fillStyle = '#42544c';
  ctx.beginPath(); ctx.roundRect(w / 2 - 12, h - 64, 24, 18, 5); ctx.fill();
  ctx.strokeStyle = '#2c3a34';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(w / 2 - 12, h - 64, 24, 18, 5); ctx.stroke();
  // Compass card on the panel.
  ctx.fillStyle = '#0b1512';
  ctx.beginPath(); ctx.roundRect(w / 2 - 60, top + 8, 120, 26, 6); ctx.fill();
  ctx.fillStyle = '#eafaf2';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`HDG ${String(Math.round(((plane.heading * 57.2958) % 360 + 360) % 360)).padStart(3, '0')}°`, w / 2, top + 22);
}

// ---------------------------------------------------------------------------
// Kneeboard: a minimap (left) and the active checklist (right), flanking
// the stick in the lower half of the cockpit panel.
// ---------------------------------------------------------------------------

function drawKneeboard(ctx, w, plane, mission, world, time) {
  const y = 622, ph = 88;
  ctx.fillStyle = '#0b1512';
  ctx.strokeStyle = 'rgba(150,220,200,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(292, y, 252, ph, 8); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(728, y, 248, ph, 8); ctx.fill(); ctx.stroke();

  // Minimap: north-up, plane-centred, ±450 m vertically. Rings are drawn
  // as markers, not to scale — the next ring is the gold one, pulsing.
  const mx = 300, my = 630, mw = 236, mh = 72;
  const s = mh / 900; // px per metre, vertical range
  const cx = mx + mw / 2, cy = my + mh / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
  ctx.fillStyle = '#0e2a26';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(150,220,200,0.14)';
  ctx.lineWidth = 1;
  for (let gx = cx % 12; gx < mx + mw; gx += 12) { ctx.beginPath(); ctx.moveTo(gx, my); ctx.lineTo(gx, my + mh); ctx.stroke(); }
  for (let gy = cy % 12; gy < my + mh; gy += 12) { ctx.beginPath(); ctx.moveTo(mx, gy); ctx.lineTo(mx + mw, gy); ctx.stroke(); }
  const toMap = (wx, wz) => [cx + (wx - plane.x) * s, cy + (wz - plane.z) * s];
  for (const t of world.karsts) {
    const [kx, ky] = toMap(t.x, t.z);
    if (kx < mx - 4 || kx > mx + mw + 4 || ky < my - 4 || ky > my + mh + 4) continue;
    ctx.fillStyle = 'rgba(140,160,140,0.75)';
    ctx.beginPath(); ctx.arc(kx, ky, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  for (const v of world.villages) {
    const [vx, vy] = toMap(v.x, v.z);
    if (vx < mx || vx > mx + mw || vy < my || vy > my + mh) continue;
    ctx.fillStyle = '#5ad8d0';
    ctx.beginPath(); ctx.arc(vx, vy, 3, 0, Math.PI * 2); ctx.fill();
  }
  const [dx, dy] = toMap(world.carrier.x, world.carrier.z);
  if (dx >= mx && dx <= mx + mw && dy >= my && dy <= my + mh) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(dx - 2.5, dy - 2.5, 5, 5);
  }
  const nextRing = world.rings.find((r) => !r.passed);
  for (const r of world.rings) {
    if (r.passed) continue;
    const [rx, ry] = toMap(r.x, r.z);
    if (rx < mx || rx > mx + mw || ry < my || ry > my + mh) continue;
    if (r === nextRing) {
      const pulse = 5 + Math.sin(time * 4) * 1.5;
      ctx.strokeStyle = '#ffd76a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffd76a';
      ctx.beginPath(); ctx.arc(rx, ry, 2.5, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(255,215,106,0.55)';
      ctx.beginPath(); ctx.arc(rx, ry, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (mission.id === 'rescue') {
    const [bx, by] = toMap(world.boat.x, world.boat.z);
    if (bx >= mx && bx <= mx + mw && by >= my && by <= my + mh) {
      ctx.fillStyle = '#ff7a1e';
      ctx.beginPath(); ctx.arc(bx, by, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (mission.id === 'intercept' && world.drone) {
    const [dx2, dy2] = toMap(world.drone.x, world.drone.z);
    if (dx2 >= mx && dx2 <= mx + mw && dy2 >= my && dy2 <= my + mh) {
      ctx.fillStyle = '#ff4a3a';
      ctx.beginPath(); ctx.arc(dx2, dy2, 3.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The Viper, centre of the map, pointing along her heading.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();

  // Kneeboard text: next objective, fuel/airframe, mission progress.
  const target = missionTarget(mission, world, plane);
  const tdist = Math.round(Math.hypot(target.x - plane.x, target.y - plane.y, target.z - plane.z));
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 13px system-ui, sans-serif';
  ctx.fillText('KNEEBOARD', 740, y + 16);
  ctx.fillStyle = '#eafaf2';
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText(`${target.label} — ${tdist} m`, 740, y + 38);
  ctx.fillStyle = '#cfeee0';
  ctx.fillText(`FUEL ${Math.round(plane.fuel)}%  •  AIRFRAME ${Math.round(plane.damage)}%  •  THR ${Math.round(plane.throttle * 100)}%`, 740, y + 58);
  ctx.fillText(missionProgress(mission, world), 740, y + 76);
}

// aircraft-render.js — the KARST QUEEN K-2, drawn to look built.
// One job: the aircraft itself — the big orange-and-white twin-prop
// amphibian in chase view, and the lit cockpit panel on V.
// Gull wing with dihedral, twin fins, stepped hull, sponsons, window rows,
// prop discs with yellow tips — a crafted machine, not a flat tube.
// Orange against teal water reads at any size, including a thumbnail.
// Feed notes: SIROCCO POST / CINDERWING / AURORA CARGO all read at
// thumbnail because of a light airframe + one bold accent colour in big
// blocks + visible prop discs; the K-2 keeps her own orange-white livery
// and Ha Long dawn — the silhouette and the detail density are the lesson,
// not the other entries' shapes or names.

export function drawChaseAircraft(ctx, w, h, plane, time, light = false) {
  const cx = w / 2, cy = h * 0.66;
  const S = Math.min(w, h) / 720; // scale: the Queen is LARGE in frame
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.45);
  ctx.scale(S, S);

  // Soft drop shadow on the water below the hull — two stacked ellipses,
  // a darker core and a wide faint halo, so the edge melts into the bay.
  ctx.fillStyle = 'rgba(4,24,20,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 174, 140, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(4,24,20,0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 174, 178, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floats first (behind the hull).
  drawFloat(ctx, -118, 128);
  drawFloat(ctx, 118, 128);

  // Tail: twin fins (H-tail) on a wide horizontal stabiliser, seen from
  // behind. Two fins read as a strong H at thumbnail size and are the
  // Queen's new signature — no other entry in the field flies one.
  // Stabiliser slab first.
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(-128, -72); ctx.lineTo(-112, -92); ctx.lineTo(112, -92); ctx.lineTo(128, -72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a1e';
  ctx.fillRect(-128, -80, 256, 7);
  ctx.strokeStyle = 'rgba(90,50,20,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-128, -72); ctx.lineTo(-112, -92); ctx.lineTo(112, -92); ctx.lineTo(128, -72);
  ctx.closePath(); ctx.stroke();
  // The fins: orange with white tips, K-2 on each.
  for (const s of [-1, 1]) {
    const fx = s > 0 ? 96 : -128, fw = 32;
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.moveTo(fx, -72);
    ctx.lineTo(fx + 4, -150);
    ctx.lineTo(fx + fw - 4, -150);
    ctx.lineTo(fx + fw, -72);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.moveTo(fx + 4, -150);
    ctx.lineTo(fx + fw - 4, -150);
    ctx.lineTo(fx + fw - 2, -128);
    ctx.lineTo(fx + 2, -128);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(90,30,8,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(fx, -72);
    ctx.lineTo(fx + 4, -150);
    ctx.lineTo(fx + fw - 4, -150);
    ctx.lineTo(fx + fw, -72);
    ctx.closePath(); ctx.stroke();
    ctx.font = '800 11px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('K-2', fx + fw / 2, -104);
  }

  // High gull wing: centre section flat, outer panels rising with dihedral
  // and tapering to orange tip caps. The gull break at ±150 is the new
  // silhouette — a flat bar reads as a toy; a gull reads as a seaplane.
  // Centre section.
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(-150, -118); ctx.lineTo(150, -118); ctx.lineTo(150, -96); ctx.lineTo(-150, -96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a1e';
  ctx.fillRect(-150, -118, 300, 8);
  // Outer panels (tapered, rising): root chord 22, tip chord 14.
  for (const s of [-1, 1]) {
    const rx = s * 150, tx = s * 272;
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.moveTo(rx, -118); ctx.lineTo(tx, -142); ctx.lineTo(tx, -128); ctx.lineTo(rx, -96);
    ctx.closePath(); ctx.fill();
    // Orange tip cap (last 16 px of the panel).
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.moveTo(s * 256, -138.9); ctx.lineTo(tx, -142); ctx.lineTo(tx, -128); ctx.lineTo(s * 256, -123.8);
    ctx.closePath(); ctx.fill();
    // Orange leading-edge stripe along the slanted top edge.
    ctx.strokeStyle = '#e86a1e';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(rx, -115); ctx.lineTo(tx, -139);
    ctx.stroke();
    // Panel outline.
    ctx.strokeStyle = 'rgba(90,50,20,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx, -118); ctx.lineTo(tx, -142); ctx.lineTo(tx, -128); ctx.lineTo(rx, -96);
    ctx.closePath(); ctx.stroke();
  }
  // Wing depth: a thin outline and a pale top edge so the wing reads as a
  // slab with a leading edge, not a flat bar.
  ctx.strokeStyle = 'rgba(90,50,20,0.45)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-150, -118); ctx.lineTo(150, -118); ctx.lineTo(150, -96); ctx.lineTo(-150, -96);
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-272, -142); ctx.lineTo(-150, -118); ctx.lineTo(150, -118); ctx.lineTo(272, -142);
  ctx.stroke();
  // Struts from the gull break down to the floats.
  ctx.strokeStyle = 'rgba(90,60,30,0.6)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-150, -96); ctx.lineTo(-118, 108);
  ctx.moveTo(150, -96); ctx.lineTo(118, 108);
  ctx.stroke();

  // Engine nacelles under the wing, with spinning props.
  drawEngine(ctx, -132, -88, time);
  drawEngine(ctx, 132, -88, time);

  // Fuselage: orange top, white belly, rivet lines, windows.
  ctx.fillStyle = '#e86a1e';
  ctx.beginPath();
  ctx.moveTo(-52, -118);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 132, 0, 136);
  ctx.quadraticCurveTo(40, 132, 46, 96);
  ctx.quadraticCurveTo(58, -20, 52, -118);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(-50, 30);
  ctx.quadraticCurveTo(-46, 96, -40, 128);
  ctx.quadraticCurveTo(0, 136, 40, 128);
  ctx.quadraticCurveTo(46, 96, 50, 30);
  ctx.quadraticCurveTo(0, 52, -50, 30);
  ctx.closePath(); ctx.fill();
  // Depth cues: a thin dark outline around the hull, a warm highlight
  // along the spine and a cool shade low on the belly, so the fuselage
  // reads round instead of drawn-on.
  ctx.strokeStyle = 'rgba(90,30,8,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-52, -118);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 132, 0, 136);
  ctx.quadraticCurveTo(40, 132, 46, 96);
  ctx.quadraticCurveTo(58, -20, 52, -118);
  ctx.closePath(); ctx.stroke();
  const fg = ctx.createLinearGradient(0, -118, 0, 136);
  fg.addColorStop(0, 'rgba(255,235,200,0.26)');
  fg.addColorStop(0.35, 'rgba(255,235,200,0)');
  fg.addColorStop(1, 'rgba(40,10,0,0.22)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-52, -118);
  ctx.quadraticCurveTo(-58, -20, -46, 96);
  ctx.quadraticCurveTo(-40, 132, 0, 136);
  ctx.quadraticCurveTo(40, 132, 46, 96);
  ctx.quadraticCurveTo(58, -20, 52, -118);
  ctx.closePath(); ctx.fill();
  // Sponsons: stub wings on the hull sides at the step — the classic
  // amphibian giveaway, and the extra width that makes the hull read.
  for (const s of [-1, 1]) {
    const sx = s > 0 ? 48 : -84;
    ctx.fillStyle = '#e86a1e';
    ctx.beginPath();
    ctx.moveTo(sx, 36); ctx.lineTo(sx + 36, 36); ctx.lineTo(sx + 30, 62); ctx.lineTo(sx + 6, 62);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(sx, 36, 36, 5);
    ctx.strokeStyle = 'rgba(90,30,8,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, 36); ctx.lineTo(sx + 36, 36); ctx.lineTo(sx + 30, 62); ctx.lineTo(sx + 6, 62);
    ctx.closePath(); ctx.stroke();
  }
  // Rivet lines down the fuselage.
  ctx.strokeStyle = 'rgba(120,50,10,0.45)';
  ctx.lineWidth = 1.2;
  for (const yy of [-80, -40, 0, 40, 80]) {
    ctx.beginPath(); ctx.moveTo(-52, yy); ctx.quadraticCurveTo(0, yy + 6, 52, yy); ctx.stroke();
  }
  // Rivet dots along each frame line.
  ctx.fillStyle = 'rgba(120,50,10,0.5)';
  for (const yy of [-80, -40, 0, 40, 80]) {
    for (let xx = -48; xx <= 48; xx += 16) {
      ctx.beginPath(); ctx.arc(xx, yy + 3, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Longitudinal panel lines down the hull.
  ctx.strokeStyle = 'rgba(120,50,10,0.35)';
  ctx.lineWidth = 1;
  for (const xx of [-26, 26]) {
    ctx.beginPath(); ctx.moveTo(xx, -100); ctx.quadraticCurveTo(xx + (xx > 0 ? 4 : -4), 10, xx, 118); ctx.stroke();
  }
  // Gold cheatline along the orange/white boundary, with a dark pinstripe
  // under it — the livery line that ties the hull together.
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-50, 30); ctx.quadraticCurveTo(0, 52, 50, 30); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,30,8,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-50, 35); ctx.quadraticCurveTo(0, 57, 50, 35); ctx.stroke();
  // Planing step across the belly + the keel ridge down the V-bottom.
  ctx.strokeStyle = 'rgba(90,30,8,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-47, 64); ctx.quadraticCurveTo(0, 70, 47, 64); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-46, 69); ctx.quadraticCurveTo(0, 75, 46, 69); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,30,8,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(0, 130); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,200,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(3, 66); ctx.lineTo(3, 128); ctx.stroke();
  // Cabin windows: the rear band with a centre divider and a diagonal
  // glint, plus a row of three side windows on each flank — the detail
  // that makes the hull read as a cabin, not a tube.
  ctx.fillStyle = '#17324a';
  ctx.beginPath(); ctx.roundRect(-34, -104, 68, 26, 8); ctx.fill();
  ctx.fillStyle = 'rgba(160,210,235,0.55)';
  ctx.beginPath(); ctx.roundRect(-30, -100, 60, 10, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(23,50,74,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -104); ctx.lineTo(0, -78); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-28, -82); ctx.lineTo(-8, -102); ctx.stroke();
  for (const s of [-1, 1]) {
    for (const wy of [-88, -58, -28]) {
      ctx.fillStyle = '#17324a';
      ctx.beginPath(); ctx.roundRect(s > 0 ? 41 : -50, wy, 9, 13, 3); ctx.fill();
      ctx.fillStyle = 'rgba(160,210,235,0.5)';
      ctx.fillRect(s > 0 ? 42 : -49, wy + 1, 7, 3);
    }
  }
  // Registration, painted low on the tail — the name itself lives in the
  // HUD banner now, off the wing art.
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('K-2 • HA LONG BAY', 0, 108);

  // Navigation lights with glow halos at the new wingtips, the blinking
  // beacon on the stabiliser, and the landing-light lens on the wing
  // centre — it glows only when the light is actually on (medevac, or F).
  for (const [lx, col] of [[-272, '#ff3b30'], [272, '#37e08a']]) {
    ctx.fillStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(lx, -135, 7, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(lx, -135, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = '#ff4a3a';
    ctx.shadowColor = '#ff4a3a'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, -132, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // Landing-light lens on the wing centre leading edge.
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath(); ctx.roundRect(-11, -120, 22, 9, 4); ctx.fill();
  ctx.fillStyle = light ? '#fff6cf' : '#c8d8de';
  ctx.beginPath(); ctx.roundRect(-8, -118, 16, 5, 2); ctx.fill();
  if (light) {
    const lg = ctx.createRadialGradient(0, -115, 2, 0, -115, 42);
    lg.addColorStop(0, 'rgba(255,246,207,0.85)');
    lg.addColorStop(1, 'rgba(255,246,207,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(0, -115, 42, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFloat(ctx, x, y) {
  ctx.fillStyle = '#d8542a';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 46);
  ctx.quadraticCurveTo(x - 18, y + 30, x - 6, y + 52);
  ctx.lineTo(x + 6, y + 52);
  ctx.quadraticCurveTo(x + 18, y + 30, x + 16, y - 46);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(x - 16, y - 46, 32, 8);
  // Centre seam, spray rail on the outer side, and the float step.
  ctx.strokeStyle = 'rgba(90,40,10,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.lineTo(x, y + 40); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,220,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + (x < 0 ? -15 : 15), y - 20); ctx.lineTo(x + (x < 0 ? -15 : 15), y + 30); ctx.stroke();
  ctx.strokeStyle = 'rgba(90,40,10,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - 15, y + 22); ctx.lineTo(x + 15, y + 22); ctx.stroke();
  // Water rudder at the stern.
  ctx.fillStyle = '#b34a24';
  ctx.beginPath();
  ctx.moveTo(x - 5, y + 50); ctx.lineTo(x + 5, y + 50); ctx.lineTo(x + 3, y + 64); ctx.lineTo(x - 3, y + 64);
  ctx.closePath(); ctx.fill();
}

// One engine nacelle with a spinning prop disc.
function drawEngine(ctx, x, y, time) {
  ctx.fillStyle = '#c65a2e';
  ctx.beginPath();
  ctx.roundRect(x - 30, y - 12, 60, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(x - 30, y - 12, 60, 6);
  // Intake on top, exhaust stub on the outboard underside.
  ctx.fillStyle = '#3a2418';
  ctx.beginPath(); ctx.ellipse(x, y - 6, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a4a4a';
  ctx.beginPath(); ctx.roundRect(x + (x < 0 ? -40 : 30), y + 14, 10, 7, 2); ctx.fill();
  // Prop disc: bigger and brighter, blades with yellow tips — the
  // spinning-prop read that SIROCCO POST and AURORA CARGO get from
  // their discs.
  const a = time * 26 + x;
  ctx.save();
  ctx.translate(x, y + 4);
  const dg = ctx.createRadialGradient(0, 0, 6, 0, 0, 54);
  dg.addColorStop(0, 'rgba(200,215,225,0.16)');
  dg.addColorStop(0.8, 'rgba(200,215,225,0.32)');
  dg.addColorStop(1, 'rgba(200,215,225,0.10)');
  ctx.fillStyle = dg;
  ctx.beginPath(); ctx.arc(0, 0, 54, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,245,248,0.28)';
  ctx.lineWidth = 10;
  for (const b of [0.5, Math.PI + 0.5]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + b) * 8, Math.sin(a + b) * 8);
    ctx.lineTo(Math.cos(a + b) * 52, Math.sin(a + b) * 52);
    ctx.stroke();
  }
  // Main blades, pale with a yellow tip on each.
  for (const b of [0, Math.PI]) {
    ctx.strokeStyle = 'rgba(240,245,248,0.8)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + b) * 8, Math.sin(a + b) * 8);
    ctx.lineTo(Math.cos(a + b) * 40, Math.sin(a + b) * 40);
    ctx.stroke();
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + b) * 40, Math.sin(a + b) * 40);
    ctx.lineTo(Math.cos(a + b) * 52, Math.sin(a + b) * 52);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#2a2a2a';
  ctx.beginPath(); ctx.arc(x, y + 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(x, y + 4, 3, 0, Math.PI * 2); ctx.fill();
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

  // Six lit gauges in a row.
  const gy = top + 86, gr = 44, gap = 108;
  const cx0 = w / 2 - gap * 2.5;
  const gauges = [
    ['RPM', plane.throttle * 0.92 + 0.08, { max: 2700 }],
    ['AIRSPEED', plane.speed / 82, { max: 160 }],
    ['ALT', Math.min(1, plane.y / 320), { max: 1000 }],
    ['FUEL', plane.fuel / 100, { max: 100 }],
    ['OIL P', 0.72, { max: 90 }],
    ['HULL', plane.damage / 100, { max: 100, red: 0.6 }],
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
  // Kneeboard: two panels flanking the yoke — a minimap on the left, the
  // active checklist on the right. The lower half of the panel was bare
  // black; now it works.
  drawKneeboard(ctx, w, plane, mission, world, time);
  // Yoke, low at the bottom edge so it never covers the console line.
  ctx.strokeStyle = '#2c3a34';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 70, h - 2); ctx.lineTo(w / 2 - 70, h - 42);
  ctx.moveTo(w / 2 + 70, h - 2); ctx.lineTo(w / 2 + 70, h - 42);
  ctx.stroke();
  ctx.strokeStyle = '#42544c';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(w / 2, h + 8, 74, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  // Compass card on the panel.
  ctx.fillStyle = '#0b1512';
  ctx.beginPath(); ctx.roundRect(w / 2 - 60, top + 8, 120, 26, 6); ctx.fill();
  ctx.fillStyle = '#eafaf2';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(`HDG ${String(Math.round(((plane.heading * 57.2958) % 360 + 360) % 360)).padStart(3, '0')}°`, w / 2, top + 22);
}

// ---------------------------------------------------------------------------
// Kneeboard: a minimap (left) and the active checklist (right), flanking
// the yoke in the lower half of the cockpit panel.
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
  const [dx, dy] = toMap(world.dock.x, world.dock.z);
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
  // The Queen, centre of the map, pointing along her heading.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.heading);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();

  // Kneeboard text: next objective, fuel/hull, mission progress.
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
  ctx.fillText(`FUEL ${Math.round(plane.fuel)}%  •  HULL ${Math.round(plane.damage)}%  •  THR ${Math.round(plane.throttle * 100)}%`, 740, y + 58);
  ctx.fillText(missionProgress(mission, world), 740, y + 76);
}

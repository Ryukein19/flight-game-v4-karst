// aircraft-render.js — the KARST QUEEN K-2, drawn to look built.
// One job: the aircraft itself — the big orange-and-white twin-prop
// amphibian in chase view, and the lit cockpit panel on V.
// High wing, twin props, hull and floats, rivet lines, lit beacon.
// Orange against teal water reads at any size, including a thumbnail.

export function drawChaseAircraft(ctx, w, h, plane, time) {
  const cx = w / 2, cy = h * 0.66;
  const S = Math.min(w, h) / 720; // scale: the Queen is LARGE in frame
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.45);
  ctx.scale(S, S);

  // Soft shadow on the water below the hull.
  ctx.fillStyle = 'rgba(6,30,26,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 168, 150, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Floats first (behind the hull).
  drawFloat(ctx, -118, 128);
  drawFloat(ctx, 118, 128);

  // Tail: vertical fin and horizontal stabiliser, seen from behind.
  ctx.fillStyle = '#e86a1e';
  ctx.beginPath();
  ctx.moveTo(-14, -58); ctx.lineTo(-10, -128); ctx.lineTo(16, -128); ctx.lineTo(20, -58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(-118, -72); ctx.lineTo(-104, -92); ctx.lineTo(104, -92); ctx.lineTo(118, -72);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a1e';
  ctx.fillRect(-118, -80, 236, 7);

  // High wing, spanning the frame, with struts down to the floats.
  ctx.fillStyle = '#f4f1e8';
  ctx.beginPath();
  ctx.moveTo(-268, -96); ctx.lineTo(-252, -118); ctx.lineTo(252, -118); ctx.lineTo(268, -96);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e86a1e';
  ctx.fillRect(-268, -104, 536, 8);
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
  // Rivet lines down the fuselage.
  ctx.strokeStyle = 'rgba(120,50,10,0.45)';
  ctx.lineWidth = 1.2;
  for (const yy of [-80, -40, 0, 40, 80]) {
    ctx.beginPath(); ctx.moveTo(-52, yy); ctx.quadraticCurveTo(0, yy + 6, 52, yy); ctx.stroke();
  }
  // Cabin windows (rear view: the back of the cabin, plus side glass).
  ctx.fillStyle = '#17324a';
  ctx.beginPath(); ctx.roundRect(-34, -104, 68, 26, 8); ctx.fill();
  ctx.fillStyle = 'rgba(160,210,235,0.55)';
  ctx.beginPath(); ctx.roundRect(-30, -100, 60, 10, 5); ctx.fill();
  // Name and registration, painted on the tail.
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('KARST QUEEN', 0, -118);
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('K-2 • HA LONG BAY', 0, 108);

  // Navigation lights and the blinking beacon.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(-268, -106, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#37e08a';
  ctx.beginPath(); ctx.arc(268, -106, 5, 0, Math.PI * 2); ctx.fill();
  if (Math.sin(time * 4) > 0) {
    ctx.fillStyle = '#ff4a3a';
    ctx.shadowColor = '#ff4a3a'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, -132, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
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
  ctx.strokeStyle = 'rgba(90,40,10,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 44); ctx.lineTo(x, y + 40); ctx.stroke();
}

// One engine nacelle with a spinning prop disc.
function drawEngine(ctx, x, y, time) {
  ctx.fillStyle = '#c65a2e';
  ctx.beginPath();
  ctx.roundRect(x - 30, y - 12, 60, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#f4f1e8';
  ctx.fillRect(x - 30, y - 12, 60, 6);
  // Prop disc: translucent, with two blades sweeping.
  const a = time * 26 + x;
  ctx.save();
  ctx.translate(x, y + 4);
  ctx.fillStyle = 'rgba(200,215,225,0.28)';
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(240,245,248,0.75)';
  ctx.lineWidth = 5;
  for (const b of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + b) * 8, Math.sin(a + b) * 8);
    ctx.lineTo(Math.cos(a + b) * 44, Math.sin(a + b) * 44);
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

// Draws the instrument panel across the bottom of the screen. The world is
// already painted above it; the panel's top edge is the windscreen frame.
export function drawCockpitPanel(ctx, w, h, plane, mission, time) {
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

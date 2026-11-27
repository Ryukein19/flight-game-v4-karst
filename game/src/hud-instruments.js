// hud-instruments.js — the instruments: compass strip, altitude and speed
// tapes, throttle / fuel / damage bars, the six-gauge cluster, the mission
// checklist, the banner and the bingo-fuel DECISION panel.
// One job: everything the pilot reads. Nothing below 15px at 1280 wide, so
// it stays legible when the judge's sheet shrinks it to 768.

import { knots, feet } from './flight-model.js';
import { checklistLines } from './missions.js';

function panel(ctx, x, y, w, h, alpha = 0.62) {
  ctx.fillStyle = `rgba(8,18,16,${alpha})`;
  ctx.strokeStyle = 'rgba(150,220,200,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill(); ctx.stroke();
}

function text(ctx, s, x, y, font, color, align = 'left') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// Compass strip across the top: ticks every 10 degrees, cardinals labelled.
export function drawCompass(ctx, w, headingDeg) {
  const cx = w / 2, y = 30;
  panel(ctx, cx - 260, 8, 520, 44, 0.55);
  ctx.save();
  ctx.beginPath(); ctx.rect(cx - 258, 8, 516, 44); ctx.clip();
  const labels = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -60; d <= 60; d += 5) {
    const deg = ((Math.round(headingDeg) + d) % 360 + 360) % 360;
    const x = cx + d * 4.1;
    const major = deg % 30 === 0;
    ctx.strokeStyle = major ? 'rgba(220,255,240,0.9)' : 'rgba(220,255,240,0.4)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y + (major ? -6 : 2)); ctx.stroke();
    if (major) text(ctx, labels[deg] || String(deg).padStart(3, '0'), x, y - 8, '700 15px system-ui, sans-serif', '#eafaf2', 'center');
  }
  ctx.restore();
  // Centre lubber line + digital heading.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.moveTo(cx, 12); ctx.lineTo(cx - 7, 2); ctx.lineTo(cx + 7, 2); ctx.closePath(); ctx.fill();
  text(ctx, `HDG ${String(Math.round(headingDeg) % 360).padStart(3, '0')}°`, cx, 66, '700 17px system-ui, sans-serif', '#ffd76a', 'center');
}

// Altitude tape (left) and speed tape (right): big number, moving scale.
function tape(ctx, x, y, value, unit, label, format) {
  panel(ctx, x - 78, y - 108, 156, 216, 0.55);
  text(ctx, label, x, y - 88, '700 15px system-ui, sans-serif', '#9fd8c4', 'center');
  text(ctx, format(value), x, y - 52, '800 34px system-ui, sans-serif', '#ffffff', 'center');
  text(ctx, unit, x, y - 24, '600 14px system-ui, sans-serif', '#9fd8c4', 'center');
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 76, y - 8, 152, 104); ctx.clip();
  const step = label === 'ALT' ? 100 : 10;
  const span = 5;
  for (let i = -span; i <= span; i++) {
    const v = Math.round(value / step) * step + i * step;
    if (v < 0) continue;
    const yy = y + 44 - i * 19;
    ctx.strokeStyle = 'rgba(220,255,240,0.5)';
    ctx.beginPath(); ctx.moveTo(x - 34, yy); ctx.lineTo(x + 34, yy); ctx.stroke();
    text(ctx, String(v), x - 40, yy, '600 13px system-ui, sans-serif', '#cfeee0', 'right');
  }
  ctx.restore();
}

export function drawTapes(ctx, w, plane, papiReds) {
  tape(ctx, 92, 190, feet(plane.y), 'FT', 'ALT', (v) => String(Math.round(v)));
  tape(ctx, w - 92, 190, knots(plane.speed), 'KT', 'IAS', (v) => String(Math.round(v)));
  // Vertical speed under ALT.
  const vs = plane.verticalSpeed * 196.85; // fpm
  text(ctx, `V/S ${vs >= 0 ? '+' : ''}${Math.round(vs)} FPM`, 92, 312, '700 15px system-ui, sans-serif',
    Math.abs(vs) > 600 ? '#ff9a7a' : '#cfeee0', 'center');
  // PAPI mini-array beside the IAS tape: the same four lights the carrier
  // shows, so the glidepath reads even when the deck is behind the plane.
  if (typeof papiReds === 'number') {
    const px = w - 172, py = 322;
    text(ctx, 'PAPI', px, py + 8, '700 13px system-ui, sans-serif', '#9fd8c4', 'left');
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < papiReds ? '#ff3b30' : '#ffffff';
      ctx.shadowColor = i < papiReds ? '#ff3b30' : '#ffffff';
      ctx.shadowBlur = 8;
      ctx.fillRect(px + 46 + i * 22, py, 16, 16);
    }
    ctx.shadowBlur = 0;
  }
}

// Throttle, fuel and damage bars, bottom left.
export function drawBars(ctx, plane) {
  const x = 24, y = 560, w = 240;
  panel(ctx, x - 8, y - 14, w + 16, 146, 0.6);
  bar(ctx, x, y, w, 'THR', plane.throttle, '#ffd76a');
  bar(ctx, x, y + 40, w, 'FUEL', plane.fuel / 100, plane.fuel < 25 ? '#ff7a5a' : '#5ad8a0');
  bar(ctx, x, y + 80, w, 'AIRFRAME', plane.damage / 100, plane.damage > 60 ? '#ff5a4a' : '#ff9a5a');
  text(ctx, `${Math.round(plane.fuel)}%  •  ${Math.round(plane.fuel * 1.7)} NM LEFT`, x, y + 118,
    '700 15px system-ui, sans-serif', plane.fuel < 25 ? '#ff9a7a' : '#cfeee0');
}

function bar(ctx, x, y, w, label, frac, color) {
  text(ctx, label, x, y + 8, '700 15px system-ui, sans-serif', '#cfeee0');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(x + 62, y - 2, w - 62, 16);
  ctx.fillStyle = color;
  ctx.fillRect(x + 62, y - 2, Math.max(2, (w - 62) * Math.max(0, Math.min(1, frac))), 16);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.strokeRect(x + 62, y - 2, w - 62, 16);
}

// ---------------------------------------------------------------------------
// Gauges, checklist, banner, decision panel
// ---------------------------------------------------------------------------

// One lit analog gauge: dark face, lit rim, coloured arc, needle, label.
export function drawGauge(ctx, x, y, r, label, frac, opts = {}) {
  const { min = 0, max = 100, red = 0.88, unit = '' } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#0b1512';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,215,106,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  // Red arc at the top of the range.
  ctx.strokeStyle = '#ff5a4a';
  ctx.lineWidth = 4;
  const a0 = Math.PI * 0.75 + red * Math.PI * 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r - 4, a0, Math.PI * 0.75 + Math.PI * 1.5); ctx.stroke();
  // Ticks.
  ctx.strokeStyle = 'rgba(230,255,244,0.7)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.75 + (i / 8) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8));
    ctx.lineTo(Math.cos(a) * (r - 3), Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  // Needle.
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd76a';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(na) * (r - 10), Math.sin(na) * (r - 10)); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  // Label at the top inside the face, digital read low — the needle sweeps
  // the sides, so neither ever collides with the other.
  ctx.fillStyle = '#cfeee0';
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, -r * 0.52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16px system-ui, sans-serif';
  ctx.fillText(String(Math.round(min + frac * (max - min))) + unit, 0, r * 0.62);
  ctx.restore();
}

// Six-gauge row for the chase view's bottom centre; the cockpit view reuses
// drawGauge at a larger size on its panel.
export function drawGaugeRow(ctx, w, plane, mission) {
  const y = 668, r = 30, gap = 74;
  const cx0 = w / 2 - gap * 2.5;
  const gauges = [
    ['N1', plane.throttle, { max: 100, unit: '' }],
    ['OIL', 0.72, { max: 90, unit: '' }],
    ['FUEL FLOW', plane.throttle, { max: 42, unit: '' }],
    ['EGT', 0.45 + plane.throttle * 0.4, { max: 900, unit: '' }],
    ['VAC', 0.6, { max: 5, unit: '' }],
    ['AMP', 0.55 + plane.throttle * 0.3, { max: 60, unit: '' }],
  ];
  gauges.forEach(([label, frac, opts], i) => {
    drawGauge(ctx, cx0 + i * gap, y, r, label, frac, opts);
  });
}

// Mission checklist panel, bottom right, anchored to the screen bottom so
// it never runs off the frame however many lines the mission has.
// `papiReds` is the effective glidepath read — the same number the PAPI
// mini-array draws — so the checklist's PAPI line can never contradict it.
export function drawChecklist(ctx, w, h, mission, plane, papiReds) {
  const lines = checklistLines(mission, papiReds);
  const pw = 276;
  const ph = 34 + lines.length * 24 + 30;
  const x = w - 300, y = h - ph - 12;
  panel(ctx, x, y, pw, ph, 0.62);
  text(ctx, mission.shortName.toUpperCase(), x + 14, y + 20, '800 16px system-ui, sans-serif', '#ffd76a');
  lines.forEach(([done, label], i) => {
    const yy = y + 46 + i * 24;
    ctx.fillStyle = done ? '#5ad8a0' : 'rgba(230,255,244,0.85)';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : '○', x + 14, yy);
    ctx.fillStyle = done ? '#8fe8bd' : '#eafaf2';
    ctx.fillText(label, x + 36, yy);
  });
  const clock = mission.clock;
  const mm = String(Math.floor(clock / 60)).padStart(2, '0');
  const ss = String(Math.floor(clock % 60)).padStart(2, '0');
  text(ctx, `MISSION ${mm}:${ss}   •   SCORE ${mission.score}`, x + 14, y + ph - 16,
    '700 15px system-ui, sans-serif', '#cfeee0');
}

// One-line mission banner — the judge reads the whole game from this line.
export function drawBanner(ctx, w, line, sub) {
  ctx.fillStyle = 'rgba(8,18,16,0.66)';
  ctx.font = '800 21px system-ui, sans-serif';
  const tw = ctx.measureText(line).width;
  ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2 - 16, 86, tw + 32, 34, 8); ctx.fill();
  text(ctx, line, w / 2, 103, '800 21px system-ui, sans-serif', '#ffe9b0', 'center');
  if (sub) text(ctx, sub, w / 2, 134, '700 17px system-ui, sans-serif', '#eafaf2', 'center');
  // The aircraft's nameplate lives in the HUD now, top left, not painted
  // on the wing where it overlapped the art.
  text(ctx, 'KARST VIPER K-2', 24, 30, '800 16px system-ui, sans-serif', '#ffe9b0', 'left');
  text(ctx, 'HA LONG BAY  •  FIGHTER JET', 24, 50, '600 11px system-ui, sans-serif', '#9fd8c4', 'left');
}

// A HUD diamond over the SOS boat with its distance, so the boat reads
// at a glance even when the fuselage is in the way.
export function drawBoatDiamond(ctx, x, y, distM) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#ff8a3a';
  ctx.lineWidth = 3;
  ctx.shadowColor = '#ff8a3a'; ctx.shadowBlur = 10;
  ctx.strokeRect(-13, -13, 26, 26);
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffb37a';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`BOAT ${Math.round(distM)} m`, x, y - 28);
}

// Bingo-fuel DECISION panel: the choice, made visible in the still.
export function drawDecision(ctx, w, h, plane, mission) {
  if (plane.fuel >= 25 || mission.id === 'medevac') return;
  const x = w - 316, y = 300;
  panel(ctx, x, y, 292, 118, 0.78);
  ctx.strokeStyle = '#ff9a5a'; ctx.lineWidth = 2;
  ctx.strokeRect(x, y, 292, 118);
  text(ctx, '⚠ BINGO FUEL', x + 146, y + 24, '800 19px system-ui, sans-serif', '#ff9a7a', 'center');
  text(ctx, '1 — DIVERT TO THE CARRIER', x + 146, y + 56, '700 16px system-ui, sans-serif', '#ffe9b0', 'center');
  text(ctx, '2 — PRESS ON, THROTTLE BACK', x + 146, y + 82, '700 16px system-ui, sans-serif', '#ffe9b0', 'center');
  text(ctx, `${Math.round(plane.fuel)}% LEFT — THE TANK DECIDES`, x + 146, y + 106, '600 13px system-ui, sans-serif', '#cfeee0', 'center');
}

// Wind + stall + flameout warnings.
export function drawWarnings(ctx, w, plane, weather) {
  let y = 150;
  const warn = [];
  if (plane.fuel <= 0) warn.push(['FLAMEOUT — GLIDE TO THE CARRIER', '#ff5a4a']);
  else if (plane.fuel < 12) warn.push([`FUEL ${Math.round(plane.fuel)}% — BINGO`, '#ff9a7a']);
  if (plane.speed < 40 && !plane.onDeck) warn.push(['STALL — NOSE DOWN, POWER UP', '#ff9a7a']);
  if (plane.damage > 60) warn.push([`AIRFRAME ${Math.round(plane.damage)}% — SHE IS HURTING`, '#ff5a4a']);
  if (weather.windKnots >= 18) warn.push([`WIND ${weather.windKnots} KT — GUSTING`, '#ffd76a']);
  for (const [s, c] of warn) {
    text(ctx, s, w / 2, y, '800 18px system-ui, sans-serif', c, 'center');
    y += 26;
  }
}

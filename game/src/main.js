// main.js — game loop, input, and render orchestration.
// One job: wire the modules together into a playable game. The flight model
// flies, the terrain draws the bay, the missions set the goals, the HUD
// reads them out, and the scripted pilot flies the screenshots.

import { newPlane, stepFlight, stepWater, checkKarstStrike, stepSquallDamage, isDead } from './flight-model.js';
import { buildWorld, makeCamera, project, horizonY, drawSky, drawWater, drawFarRidge, drawWorldObjects, drawBoat, papiReds } from './karst-terrain.js';
import { newParticles, burstSpray, stepParticles, stepWake, drawWake, drawSpray, drawFloatRing, waveHeight } from './water-physics.js';
import { drawCompass, drawTapes, drawBars, drawGaugeRow, drawChecklist, drawBanner, drawDecision, drawWarnings, drawBoatDiamond } from './hud-instruments.js';
import { newMission, missionTarget, updateMission, dropRaft, missionProgress, checklistLines, attachVillages } from './missions.js';
import { PALETTES, newWeather, inSquall, windDrift, stepWeather, sunDirection, drawRain, drawStars, drawLandingLight } from './weather-squall.js';
import { buildDebrief, buildCrash, drawDebrief, drawCrash, drawToast } from './landing-debrief.js';
import { drawChaseAircraft, drawCockpitPanel } from './aircraft-render.js';
import { autopilotInput, autopilotWantsRaft, setupShot, shotReady, shotTimeout } from './shots.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');

const state = {
  mode: 'menu', // menu | fly | debrief | crashed | paused
  view: 'chase',
  time: 0,
  world: buildWorld(),
  plane: newPlane(),
  mission: null,
  missionId: 'mail',
  weather: newWeather('dawn'),
  weatherMode: 'dawn',
  particles: newParticles(),
  wakeTrail: [],
  debrief: null,
  crash: null,
  toast: null,
  landingLight: false,
  autopilot: false,
  shot: null,
  shotTime: 0,
  shotReady: false,
  keys: {},
  mouse: { x: 0, y: 0, active: false },
  cam: makeCamera(W, H),
};

function startMission(id) {
  state.missionId = id;
  state.mission = newMission(id, state.world);
  attachVillages(state.mission, state.world);
  state.weatherMode = id === 'rescue' ? 'squall' : id === 'medevac' ? 'night' : 'dawn';
  state.weather = newWeather(state.weatherMode);
  state.plane = newPlane();
  if (id === 'rescue') { state.plane.x = 620; state.plane.z = -380; state.plane.heading = 0.5; }
  if (id === 'medevac') { state.plane.x = 0; state.plane.z = -1980; state.plane.fuel = 34; state.landingLight = true; }
  state.debrief = null; state.crash = null; state.toast = null;
  state.particles = newParticles(); state.wakeTrail = [];
  state.mode = 'fly';
  setToast(`${state.mission.name.toUpperCase()} — ${state.mission.briefing}`, '#ffd76a');
}

function setToast(text, color) {
  state.toast = { text, color: color || '#5ad8a0', at: state.time };
}

function restart() {
  // Fresh sortie, then re-apply the shot setup if a screenshot is being flown.
  startMission(state.missionId);
  if (state.shot) setupShot(state, state.shot);
}

// Keyboard + mouse input.
const KEYMAP = {
  KeyW: 'pitchUp', ArrowUp: 'pitchUp', KeyS: 'pitchDown', ArrowDown: 'pitchDown',
  KeyA: 'rollLeft', ArrowLeft: 'rollLeft', KeyD: 'rollRight', ArrowRight: 'rollRight',
  ShiftLeft: 'thrUp', ShiftRight: 'thrUp', ControlLeft: 'thrDown', ControlRight: 'thrDown',
};
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); onSpace(); return; }
  if (e.code === 'KeyV') { state.view = state.view === 'chase' ? 'cockpit' : 'chase'; return; }
  if (e.code === 'KeyF') { state.landingLight = !state.landingLight; return; }
  if (e.code === 'KeyR') { restart(); return; }
  if (e.code === 'KeyP') { state.mode = state.mode === 'paused' ? 'fly' : state.mode === 'fly' ? 'paused' : state.mode; return; }
  if (e.code === 'Digit1') { startMission('mail'); return; }
  if (e.code === 'Digit2') { startMission('rescue'); return; }
  if (e.code === 'Digit3') { startMission('medevac'); return; }
  if (KEYMAP[e.code]) { state.keys[KEYMAP[e.code]] = true; e.preventDefault(); }
});
addEventListener('keyup', (e) => { if (KEYMAP[e.code]) state.keys[KEYMAP[e.code]] = false; });
addEventListener('mousemove', (e) => {
  state.mouse.x = (e.clientX / innerWidth - 0.5) * 2;
  state.mouse.y = (e.clientY / innerHeight - 0.5) * 2;
  state.mouse.active = true;
});
addEventListener('mousedown', () => { if (state.mode === 'menu') startMission(state.missionId); });

function onSpace() {
  if (state.mode !== 'fly') return;
  if (state.mission.id === 'rescue' && !state.mission.raftDropped) {
    const res = dropRaft(state.mission, state.world, state.plane);
    if (res === 'raft') { setToast('RAFT AWAY — right on the marker!', '#5ad8a0'); burstSpray(state.particles, state.plane.x, 1, state.plane.z, 24, 4); }
    else if (res === 'raft-miss') setToast('RAFT AWAY — but off the marker. Circle back.', '#ff9a7a');
  }
}

function readInput() {
  const k = state.keys;
  let pitch = 0, roll = 0;
  if (k.pitchUp) pitch += 1;
  if (k.pitchDown) pitch -= 1;
  if (k.rollLeft) roll -= 1;
  if (k.rollRight) roll += 1;
  if (state.mouse.active) {
    pitch += -state.mouse.y * 0.45;
    roll += state.mouse.x * 0.45;
  }
  let throttleDelta = 0;
  if (k.thrUp) throttleDelta += 0.55;
  if (k.thrDown) throttleDelta -= 0.55;
  return { pitch, roll, throttleDelta, brake: false, dropRaft: false };
}

// ---------------------------------------------------------------------------
// Update
// ---------------------------------------------------------------------------

function update(dt) {
  state.time += dt;
  if (state.shot) state.shotTime += dt;
  stepWeather(state.weather, dt, state.plane, state.world);
  // A crashed screenshot run retries by itself — the pilot flies again.
  if (state.shot && state.mode === 'crashed' && state.time - (state.crashAt || 0) > 2.5) {
    restart();
    return;
  }
  if (state.mode !== 'fly') {
    stepParticles(state.particles, dt);
    return;
  }
  const plane = state.plane;
  let input = state.autopilot ? autopilotInput(state, dt) : readInput();
  if (state.autopilot && autopilotWantsRaft(state)) {
    const res = dropRaft(state.mission, state.world, plane);
    if (res === 'raft') setToast('RAFT AWAY — right on the marker!', '#5ad8a0');
    else if (res === 'raft-miss') setToast('RAFT AWAY — off the marker.', '#ff9a7a');
  }
  stepFlight(plane, input, state.world, dt, state.time);
  windDrift(state.weather, plane, dt);
  const squallHere = inSquall(state.weather, state.world, plane);
  stepSquallDamage(plane, squallHere, dt, state.time);

  // Karst strike.
  const strike = checkKarstStrike(plane, state.world, state.time);
  if (strike === 'karst') {
    burstSpray(state.particles, plane.x, plane.y, plane.z, 40, 7);
    if (isDead(plane)) return endCrash('karst');
    setToast('KARST STRIKE — hull damage!', '#ff9a7a');
  }

  // Water contact.
  const touch = stepWater(plane, dt, state.time);
  if (touch === 'capsize') return endCrash('capsize');
  if (touch === 'hard-landing') {
    burstSpray(state.particles, plane.x, 1, plane.z, 50, 8);
    setToast('HARD TOUCHDOWN — the hull felt that', '#ff9a7a');
  }
  if (touch === 'splashdown') {
    burstSpray(state.particles, state.plane.x, 1, state.plane.z, 48, 7);
  }
  stepWake(state.wakeTrail, plane, dt);
  // Bow spray while she runs on the water: takeoff and taxi throw water.
  if (plane.onWater && plane.speed > 15) {
    burstSpray(state.particles, plane.x, 1, plane.z, 2, 3);
  }
  stepParticles(state.particles, dt);

  // Mission progress; a touchdown near the goal ends the sortie with a debrief.
  const landedInfo = touch === 'splashdown' || touch === 'hard-landing' ? touch : null;
  const events = updateMission(state.mission, state.world, plane, dt, landedInfo);
  for (const ev of events) {
    if (ev === 'ring') setToast(`RING ${state.mission.ringsPassed}/8 — +150`, '#5ad8a0');
    if (ev === 'mail') setToast(`MAIL DELIVERED — ${state.mission.deliveries}/3 villages`, '#5ad8a0');
    if (ev === 'complete') setToast(state.mission.completeText, '#ffd76a');
  }
  if (landedInfo) {
    const nearGoal = state.mission.id === 'mail'
      ? Math.hypot(plane.x - state.world.dock.x, plane.z - state.world.dock.z) < 260 && state.mission.ringsPassed === 8 && state.mission.deliveries === 3
      : state.mission.id === 'rescue'
        ? Math.hypot(plane.x - state.world.boat.x, plane.z - state.world.boat.z) < 170 && state.mission.raftDropped
        : Math.hypot(plane.x - state.world.dock.x, plane.z - state.world.dock.z) < 240;
    if (nearGoal || state.mission.complete) return endLanding();
    if (touch === 'splashdown') setToast('ON THE WATER — throttle up to take off again (Shift)', '#cfeee0');
  }
  if (isDead(plane)) return endCrash('karst');

  // Shot readiness, for the screenshot capture.
  if (state.shot && !state.shotReady && shotReady(state)) {
    state.shotReady = true;
    window.__shotReady = true;
  }
  if (state.shot && state.shotTime > shotTimeout(state.shot) && !state.shotReady) {
    state.shotReady = true; // capture what there is rather than hang
    window.__shotReady = true;
  }
}

function endLanding() {
  const p = state.plane;
  state.debrief = buildDebrief({
    sink: p.sinkAtTouch, align: p.alignAtTouch, flare: p.flareAtTouch,
    fuel: p.fuel, speed: p.speed,
  }, state.mission);
  state.mode = 'debrief';
  state.autopilot = false;
  if (state.shot === 'medevac') { state.shotReady = true; window.__shotReady = true; }
}

function endCrash(kind) {
  state.crash = buildCrash(kind, state.plane, state.mission);
  state.mode = 'crashed';
  state.crashAt = state.time;
  state.autopilot = false;
  burstSpray(state.particles, state.plane.x, 1, state.plane.z, 80, 10);
}

// ---------------------------------------------------------------------------
// Render
// ---------------------------------------------------------------------------

function cameraPose() {
  const p = state.plane;
  const fx = Math.sin(p.heading), fz = -Math.cos(p.heading);
  if (state.view === 'cockpit') {
    return {
      pos: { x: p.x + fx * 2, y: p.y + 2.2, z: p.z + fz * 2 },
      heading: p.heading, pitch: p.pitch * 0.9, roll: p.roll * 0.25,
    };
  }
  return {
    pos: { x: p.x - fx * 30, y: p.y + 8.5, z: p.z - fz * 30 },
    heading: p.heading, pitch: 0.07 + p.pitch * 0.45, roll: p.roll * 0.4,
  };
}

function render() {
  const pal = PALETTES[state.weatherMode];
  const cam = state.cam;
  const pose = cameraPose();
  const sun = sunDirection(state.weatherMode);
  const hy = horizonY(cam, pose.pitch, pose.roll);
  const sunScreen = project(cam, { x: 0, y: 0, z: 0 }, pose.heading, pose.pitch, 0,
    { x: sun.x, y: sun.y, z: sun.z });

  drawSky(ctx, cam, pal, state.time, sun);
  if (state.weatherMode === 'night') drawStars(ctx, W, H, state.time);
  drawFarRidge(ctx, cam, hy, pose.heading, pal, state.time);
  drawWater(ctx, cam, pal, hy, state.time, sunScreen ? sunScreen.x : null);
  drawLandingLight(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.plane, state.landingLight);
  drawWorldObjects(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.world, pal, state.plane, state.time);
  drawWake(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.wakeTrail);
  drawSpray(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.particles);
  drawFloatRing(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.plane, state.time);

  if (state.view === 'chase') drawChaseAircraft(ctx, W, H, state.plane, state.time, state.landingLight);
  else drawCockpitPanel(ctx, W, H, state.plane, state.mission, state.time, state.world);
  // The SOS boat (and her raft) paint again on top of the aircraft when
  // they are near and ahead — the fuselage must never hide the rescue.
  if (state.view === 'chase' && state.mission.id === 'rescue' && !state.world.boat.rescued) {
    const bp = project(cam, pose.pos, pose.heading, pose.pitch, pose.roll, { x: state.world.boat.x, y: 2, z: state.world.boat.z });
    if (bp && bp.depth < 700 && bp.x > -50 && bp.x < W + 50 && bp.y > -50 && bp.y < H + 50) {
      drawBoat(ctx, cam, pose.pos, pose.heading, pose.pitch, pose.roll, state.world.boat, pal, state.time);
    }
  }
  drawRain(ctx, W, H, state.weather, inSquall(state.weather, state.world, state.plane), state.time);

  // HUD.
  const headingDeg = ((state.plane.heading * 57.2958) % 360 + 360) % 360;
  drawCompass(ctx, W, headingDeg);
  drawTapes(ctx, W, state.plane, papiReds(state.plane, state.world.dock));
  drawBars(ctx, state.plane);
  if (state.view === 'chase') drawGaugeRow(ctx, W, state.plane, state.mission);
  drawChecklist(ctx, W, H, state.mission, state.plane);
  const target = missionTarget(state.mission, state.world, state.plane);
  const tdist = Math.round(Math.hypot(target.x - state.plane.x, target.y - state.plane.y, target.z - state.plane.z));
  const sub = state.mission.complete
    ? state.mission.completeText
    : `${target.label} — ${tdist} m   •   ${missionProgress(state.mission, state.world)}`;
  drawBanner(ctx, W, state.mission.banner, sub);
  drawDecision(ctx, W, H, state.plane, state.mission);
  drawWarnings(ctx, W, state.plane, state.weather);
  // BOAT diamond with distance, over the rescue target.
  if (state.mission.id === 'rescue' && !state.world.boat.rescued) {
    const bp = project(cam, pose.pos, pose.heading, pose.pitch, pose.roll, { x: state.world.boat.x, y: 2, z: state.world.boat.z });
    if (bp && bp.depth > 0 && bp.depth < 1500 && bp.x > 0 && bp.x < W && bp.y > 0 && bp.y < H) {
      const bdist = Math.hypot(state.world.boat.x - state.plane.x, state.world.boat.z - state.plane.z);
      drawBoatDiamond(ctx, bp.x, bp.y, bdist);
    }
  }
  if (state.mode === 'fly') drawToast(ctx, W, state.toast, state.time);

  if (state.mode === 'debrief' && state.debrief) drawDebrief(ctx, W, H, state.debrief);
  if (state.mode === 'crashed' && state.crash) drawCrash(ctx, W, H, state.crash);
  if (state.mode === 'menu') drawMenu(ctx);
  if (state.mode === 'paused') {
    ctx.fillStyle = 'rgba(6,16,14,0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — P to resume', W / 2, H / 2);
  }
}

function drawMenu(ctx) {
  ctx.fillStyle = 'rgba(6,16,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('KARST QUEEN K-2', W / 2, 150);
  ctx.fillStyle = '#eafaf2';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('HA LONG BAY AT DAWN — a twin-prop amphibian, three missions, one tank of fuel', W / 2, 192);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#9fd8c4';
  ctx.fillText('A complete flight game: chase + cockpit views, lit instruments, fuel and damage that bind, scored landings.', W / 2, 222);
  const cards = [
    ['1 — DAWN MAIL RUN', '8 rings, 3 villages, bring her home'],
    ['2 — SQUALL RESCUE', 'Drop the raft, land beside the boat'],
    ['3 — NIGHT MEDEVAC', 'One tank. Land on the lit dock.'],
  ];
  cards.forEach(([title, sub], i) => {
    const x = W / 2 - 330 + i * 230, y = 300;
    ctx.fillStyle = 'rgba(8,18,16,0.8)';
    ctx.strokeStyle = '#ffd76a';
    ctx.beginPath(); ctx.roundRect(x, y, 210, 110, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd76a';
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(title, x + 105, y + 36);
    ctx.fillStyle = '#eafaf2';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(sub, x + 105, y + 68);
  });
  ctx.fillStyle = '#eafaf2';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('W/S pitch  •  A/D bank  •  Shift/Ctrl throttle  •  SPACE raft  •  V cockpit  •  F landing light  •  R restart', W / 2, 470);
  ctx.fillStyle = '#ffd76a';
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText('PRESS 1, 2 OR 3 — OR CLICK — TO FLY', W / 2, 520);
}

// ---------------------------------------------------------------------------
// Boot + loop
// ---------------------------------------------------------------------------

state.mission = newMission('mail', state.world);
attachVillages(state.mission, state.world);
if (shotParam) {
  startMission(shotParam === 'squall' ? 'rescue' : shotParam === 'medevac' ? 'medevac' : 'mail');
  setupShot(state, shotParam);
  // setupShot re-positions the plane after startMission reset it; rebuild the
  // mission state to match the shot's weather and mode.
  state.weatherMode = shotParam === 'squall' ? 'squall' : shotParam === 'medevac' ? 'night' : 'dawn';
  state.weather = newWeather(state.weatherMode);
}
window.__shotReady = false;
window.__gameState = state;
window.addEventListener('error', (e) => { window.__gameError = String(e.message || e.error); });

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); // scheduled first: a render error must not kill the loop
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  update(dt);
  render();
}
requestAnimationFrame(frame);

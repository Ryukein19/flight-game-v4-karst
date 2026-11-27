// shots.js — the scripted pilot. It flies all three missions end to end
// from the URL (?shot=cover|cockpit|squall|medevac), so every screenshot is
// a real render of real play, and it raises window.__shotReady when the
// frame the screenshot needs is on screen.
// One job: fly the plane like a careful pilot, and know when the shot is set.

import { missionTarget } from './missions.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Steer toward the mission's current waypoint: bank to the heading, pitch
// to the altitude, throttle to the speed the phase wants.
export function autopilotInput(state, dt) {
  const plane = state.plane;
  const target = missionTarget(state.mission, state.world, plane);
  const dx = target.x - plane.x, dz = target.z - plane.z;
  const dist = Math.hypot(dx, dz);
  const desiredHeading = Math.atan2(dx, -dz);
  const diff = wrapAngle(desiredHeading - plane.heading);
  const roll = Math.max(-1, Math.min(1, diff * 1.6));

  // Altitude plan: cruise at the ring height, descend on final.
  let targetAlt = target.y;
  let targetSpeed = 56;
  if (target.kind === 'dock') {
    targetAlt = Math.max(3, Math.min(70, dist * 0.045));
    targetSpeed = dist > 500 ? 52 : dist > 180 ? 42 : 34;
    if (dist < 130 && plane.y < 14) { targetAlt = 1.5; targetSpeed = 30; }
  } else if (target.kind === 'village') {
    targetAlt = 26; targetSpeed = 46;
  } else if (target.kind === 'boat') {
    targetAlt = 55; targetSpeed = 48;
  }
  const altErr = targetAlt - plane.y;
  const pitch = Math.max(-1, Math.min(1, altErr * 0.03 - plane.verticalSpeed * 0.06));
  // Flare: nose up gently in the last metres above the water.
  const flare = plane.y < 9 && target.kind === 'dock' ? 0.55 : 0;
  const throttleDelta = (plane.speed < targetSpeed ? 0.55 : -0.7) * dt * 3;
  return {
    pitch: Math.max(-1, Math.min(1, pitch + flare)),
    roll,
    throttleDelta,
    brake: false,
    dropRaft: false,
  };
}

// The pilot drops the raft itself when it is over the marker.
export function autopilotWantsRaft(state) {
  if (state.mission.id !== 'rescue' || state.mission.raftDropped) return false;
  const b = state.world.boat;
  const d = Math.hypot(state.plane.x - b.x, state.plane.z - b.z);
  return d < 120 && state.plane.y < 110;
}

// ---------------------------------------------------------------------------
// Shot setups: where the pilot starts each frame, and when it is ready
// ---------------------------------------------------------------------------

export function setupShot(state, shot) {
  const plane = state.plane;
  state.shot = shot;
  state.autopilot = true;
  if (shot === 'cover' || shot === 'cockpit') {
    state.missionId = 'mail';
    plane.x = 0; plane.y = 64; plane.z = 1150; // 450 m south of ring 1: a long approach for the frame
    plane.heading = 0; plane.speed = 48; plane.throttle = 0.66;
    plane.fuel = 88; plane.damage = 0;
    state.view = shot === 'cockpit' ? 'cockpit' : 'chase';
    state.weatherMode = 'dawn';
  } else if (shot === 'squall') {
    state.missionId = 'rescue';
    plane.x = 620; plane.y = 62; plane.z = -380;
    plane.heading = 0.5; plane.speed = 50; plane.throttle = 0.7;
    plane.fuel = 48; plane.damage = 28; // a sortie already flown hard
    state.view = 'chase';
    state.weatherMode = 'squall';
  } else if (shot === 'medevac') {
    state.missionId = 'medevac';
    plane.x = 60; plane.y = 95; plane.z = -1980;
    plane.heading = 0; plane.speed = 52; plane.throttle = 0.62;
    plane.fuel = 34; plane.damage = 6; // one tank, nearly spent
    state.view = 'chase';
    state.weatherMode = 'night';
    state.landingLight = true;
  }
  state.shotTime = 0;
  state.shotReady = false;
}

// True when the frame the screenshot needs is on screen.
export function shotReady(state) {
  if (!state.shot) return false;
  if (state.shot === 'cover' || state.shot === 'cockpit') {
    const r = state.world.rings[0];
    const d = Math.hypot(state.plane.x - r.x, state.plane.z - r.z);
    return state.shotTime > 4 && d < 380 && !r.passed;
  }
  if (state.shot === 'squall') {
    const b = state.world.boat;
    const d = Math.hypot(state.plane.x - b.x, state.plane.z - b.z);
    return state.mission.raftDropped && state.shotTime > 6 && d < 300;
  }
  if (state.shot === 'medevac') {
    return state.mode === 'debrief'; // landed, debrief on screen
  }
  return false;
}

// How long a shot may fly before the capture gives up on it (seconds).
export function shotTimeout(shot) {
  return shot === 'medevac' ? 150 : 90;
}

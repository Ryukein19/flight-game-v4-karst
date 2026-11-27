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
  let desiredHeading = Math.atan2(dx, -dz);
  // Ring lock: inside 200 m of a ring, freeze the heading the pilot had
  // when it entered the bubble and fly straight through it. Steering at
  // the ring all the way in makes the plane orbit the ring forever — its
  // turn radius is far wider than the ring — and it never passes.
  // The bubble is 200 m, not 300: locked at 300 the heading is still
  // mid-turn and the plane flies hundreds of metres wide of the ring.
  if (target.kind === 'ring') {
    if (dist < 200) {
      if (!state.ringLock || state.ringLock.target !== target) {
        state.ringLock = { target, heading: desiredHeading };
      }
      desiredHeading = state.ringLock.heading;
    } else {
      state.ringLock = null;
    }
  } else {
    state.ringLock = null;
  }
  // On final, fly the dock heading, not the point bearing: once the plane
  // crosses the target point the bearing flips 180 degrees and the pilot
  // would turn around mid-flare and touch down sideways.
  if (target.kind === 'dock' && dist < 150) desiredHeading = 0;
  // Once low on final, the heading stays the dock heading even past the
  // target point — otherwise the bearing flips and she turns in the flare.
  if (target.kind === 'dock' && plane.y < 12) desiredHeading = 0;
  const diff = wrapAngle(desiredHeading - plane.heading);
  const roll = Math.max(-1, Math.min(1, diff * 2.0)); // snappy turns: wide arcs swing into the karsts

  // Altitude plan: cruise at the ring height, descend on final.
  // The final is flown in steps — high until close, then a steady slope —
  // and the last 200 m are flown on a vertical-speed controller, not an
  // altitude error: an altitude error alone descends too slowly to reach
  // the water before the dock slides past, and the pilot porpoises.
  let targetAlt = target.y;
  let targetSpeed = 34; // ring legs at 34 m/s: tight turns, small arcs, no karst surprises
  let pitch;
  if (target.kind === 'dock' && dist < 200) {
    targetSpeed = dist < 90 ? 36 : 40;
    const desiredVs = -Math.min(3.5, Math.max(1.2, (plane.y - 1.2) * 0.5));
    // Feedforward: the pitch that holds the wanted sink rate, plus a small
    // correction — a pure error gain oscillates (pitch moves sink ~14 m/s
    // per unit input) and she porpoises instead of descending.
    const ff = desiredVs / Math.max(10, plane.speed * 0.375);
    pitch = Math.max(-1, Math.min(1, ff + (desiredVs - plane.verticalSpeed) * 0.03));
    // Flare only in the last metres — flaring at 8 m balloons her over the
    // dock and she flies past it instead of landing on it.
    if (dist < 40 && plane.y < 3 && plane.speed > 32) pitch += 0.25;
  } else {
    if (target.kind === 'dock') {
      if (dist > 350) { targetAlt = 55; targetSpeed = 50; }
      else { targetAlt = Math.max(12, dist * 0.05); targetSpeed = 44; }
    } else if (target.kind === 'village') {
      // Stay at 60 m until close, and slow for the long return leg: the
      // 180-degree turn back south after ring 8 swings wide, and a slow
      // turn swings narrower. The mail drop itself is the last 400 m.
      targetAlt = dist > 400 ? 60 : 26;
      targetSpeed = dist > 400 ? 32 : 40;
    } else if (target.kind === 'boat') {
      targetAlt = 55; targetSpeed = 42;
    }
    // The rescue landing pattern is flown slow: a 50 m/s turn is wider
    // than the circuit and the pilot orbits the boat instead of landing.
    if (state.mission.id === 'rescue' && target.kind === 'dock') {
      targetSpeed = Math.min(targetSpeed, 34);
    }
    const altErr = targetAlt - plane.y;
    pitch = Math.max(-1, Math.min(1, altErr * 0.05 - plane.verticalSpeed * 0.03));
  }
  // Stall recovery beats everything: nose down, full power, buy speed back.
  if (plane.speed < 30 && !plane.onWater) {
    return { pitch: Math.min(pitch, -0.1), roll: roll * 0.3, throttleDelta: 0.6 * dt * 3, brake: false, dropRaft: false };
  }
  const throttleDelta = (plane.speed < targetSpeed ? 0.55 : -0.7) * dt * 3;
  return {
    pitch: Math.max(-1, Math.min(1, pitch)),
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
    plane.x = 0; plane.y = 95; plane.z = -1980; // dead on the dock centreline: a straight-in final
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

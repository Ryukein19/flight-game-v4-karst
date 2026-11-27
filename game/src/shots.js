// shots.js — the scripted pilot. It flies all four missions end to end
// from the URL (?shot=cover|cockpit|squall|medevac|intercept), so every screenshot is
// a real render of real play, and it raises window.__shotReady when the
// frame the screenshot needs is on screen.
// One job: fly the jet like a careful pilot, and know when the shot is set.
// The Viper flies faster than the old seaplane and turns on G, so the
// speeds are up, the roll gain is down (a jet turns twice as fast per
// unit of bank), and the carrier final is a steady 3-degree slope to
// the deck — the same slope the PAPI reads.

import { missionTarget } from './missions.js';
import { PLANE } from './flight-model.js';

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
  // On final, fly the extended centreline, not the deck-centre point.
  // A point target flips its bearing the moment she crosses it — and
  // she crosses the centre while still over the deck, because the deck
  // runs 120 m north of its centre — so the pilot would turn around
  // mid-flare. A bare heading lock (desiredHeading = 0) is no better:
  // it flies her parallel to the centreline and never corrects the
  // offset the wind leaves her. So aim at a point on the centreline
  // 300 m ahead of the jet: the aim point moves with her, so the
  // bearing never flips, and it still steers her back to the line when
  // she is off it. Beyond 400 m the point bearing is the efficient
  // long approach; inside it, the centreline is the landing.
  if (target.kind === 'deck' && dist < 400) {
    desiredHeading = Math.atan2(0 - plane.x, 300);
  }
  const diff = wrapAngle(desiredHeading - plane.heading);
  const roll = Math.max(-1, Math.min(1, diff * 1.2)); // jet turns fast per unit bank: gain 1.2, not 2.0

  // Altitude plan: cruise at the ring height, descend on final.
  // The carrier final is a steady 3-degree slope to the deck — the same
  // slope the PAPI reads — and the last 200 m are flown on a
  // vertical-speed controller, not an altitude error: an altitude error
  // alone descends too slowly to reach the deck before it slides past,
  // and the pilot porpoises.
  const deckY = state.world.carrier.deckY;
  let targetAlt = target.y;
  let targetSpeed = 58; // ring legs at 58 m/s: a jet's cruise, tight enough for the corridor
  let pitch;
  if (target.kind === 'deck' && dist < 200) {
    targetSpeed = dist < 90 ? 56 : 60;
    // The sink must be able to catch up: the jet crosses 200 m out at
    // ~15 m and has ~3 s to the deck, so the cap is 6 m/s with a gain
    // that flattens as she nears the deck (1.2 m/s at 2 m up — a
    // textbook trap, not a slam).
    const desiredVs = -Math.min(6.0, Math.max(1.0, (plane.y - deckY) * 0.6));
    // Feedforward: the pitch that holds the wanted sink rate. The jet's
    // pitch input is scaled by 0.30 into radians and lift multiplies by
    // up to 1.25, so the input for a sink rate is desiredVs divided by
    // (speed * 0.30 * lift) — dividing by speed alone (the old code)
    // under-pitched by 3x and she never came down. Plus a small
    // correction — a pure error gain oscillates (pitch moves sink ~24
    // m/s per unit input on the jet) and she porpoises instead of
    // descending.
    const liftF = Math.min(1.25, Math.max(0, plane.speed / PLANE.stallSpeed));
    const ff = desiredVs / Math.max(10, plane.speed * 0.30 * liftF);
    pitch = Math.max(-1, Math.min(1, ff + (desiredVs - plane.verticalSpeed) * 0.03));
    // No explicit flare: the sink controller already rounds the descent
    // out — its wanted sink falls to 1 m/s as the deck nears, which IS
    // the flare. A +0.2 pitch kick in the last metres (the old code)
    // levelled her off at deck height +2 m and she flew the whole deck
    // without ever coming down on it.
  } else {
    if (target.kind === 'deck') {
      // The 3-degree slope: altitude = deck + distance * tan(3.1°).
      targetAlt = deckY + dist * 0.055;
      targetSpeed = 65;
    } else if (target.kind === 'village') {
      // Stay at 60 m until close, and slow for the long return leg: the
      // 180-degree turn back south after ring 8 swings wide, and a slow
      // turn swings narrower. The checkpoint pass itself is the last 400 m.
      targetAlt = dist > 400 ? 60 : 26;
      targetSpeed = dist > 400 ? 55 : 58;
    } else if (target.kind === 'boat') {
      targetAlt = 55; targetSpeed = 58;
    } else if (target.kind === 'drone') {
      // The intercept is a speed match, not a flyby: far out, burn to
      // close the gap; inside 300 m, bleed down to the drone's 45 m/s
      // so she stays in the 150 m shadow bubble instead of flashing
      // past her and resetting the clock.
      targetAlt = target.y;
      targetSpeed = dist > 600 ? 90 : dist > 300 ? 65 : 48;
    } else if (target.kind === 'reentry') {
      // The go-around re-entry is flown slow: a tight turn radius keeps
      // her from overshooting the point and swinging off the centreline.
      targetAlt = 60; targetSpeed = 45;
    }
    // The rescue return is flown at cruise: the boat-to-carrier leg is
    // long and straight, no reason to hurry the tank dry.
    if (state.mission.id === 'rescue' && target.kind === 'deck') {
      targetSpeed = Math.min(targetSpeed, 62);
    }
    const altErr = targetAlt - plane.y;
    pitch = Math.max(-1, Math.min(1, altErr * 0.05 - plane.verticalSpeed * 0.03));
  }
  // Stall recovery beats everything: nose down, full power, buy speed back.
  if (plane.speed < PLANE.stallSpeed + 6 && !plane.onDeck) {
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

// The pilot drops the pod itself when it is over the marker.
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
    plane.heading = 0; plane.speed = 62; plane.throttle = 0.55;
    plane.fuel = 88; plane.damage = 0;
    state.view = shot === 'cockpit' ? 'cockpit' : 'chase';
    state.weatherMode = 'dawn';
  } else if (shot === 'squall') {
    state.missionId = 'rescue';
    plane.x = 620; plane.y = 62; plane.z = -380;
    plane.heading = 0.5; plane.speed = 62; plane.throttle = 0.6;
    plane.fuel = 48; plane.damage = 28; // a sortie already flown hard
    state.view = 'chase';
    state.weatherMode = 'squall';
  } else if (shot === 'medevac') {
    state.missionId = 'medevac';
    plane.x = 0; plane.y = 95; plane.z = -1980; // dead on the carrier centreline: a straight-in final
    plane.heading = 0; plane.speed = 65; plane.throttle = 0.55;
    plane.fuel = 34; plane.damage = 6; // one tank, nearly spent
    state.view = 'chase';
    state.weatherMode = 'night';
    state.landingLight = true;
  } else if (shot === 'intercept') {
    // Probe-only shot: the intercept has no dedicated screenshot (the
    // kit caps at four), but the pilot must still prove it end to end.
    state.missionId = 'intercept';
    plane.x = 0; plane.y = 64; plane.z = 860; // south lagoon, like the canyon start
    plane.heading = 0; plane.speed = 62; plane.throttle = 0.55;
    plane.fuel = 100; plane.damage = 0;
    state.view = 'chase';
    state.weatherMode = 'dawn';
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
    return state.mode === 'debrief'; // trapped, debrief on screen
  }
  if (state.shot === 'intercept') {
    return state.mode === 'debrief'; // shadowed + trapped, debrief on screen
  }
  return false;
}

// How long a shot may fly before the capture gives up on it (seconds).
export function shotTimeout(shot) {
  return shot === 'medevac' ? 150 : shot === 'intercept' ? 240 : 90;
}

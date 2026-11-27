// flight-model.js — the KARST QUEEN K-2's flight and water physics.
// One job: how the seaplane moves, burns fuel, takes damage, floats, and
// lands. Speeds in m/s internally; the HUD shows knots and feet.
// Throttle discipline is the game: full throttle burns the tank in about
// two and a half minutes, and a careless route does not have the fuel.

export const PLANE = {
  stallSpeed: 26,      // m/s — below this the wing gives up and she sinks
  maxSpeed: 82,        // m/s at full throttle, level
  cruiseSpeed: 58,
  fuelCapacity: 100,
  fuelBurnIdle: 0.10,  // %/s at idle
  fuelBurnFull: 0.62,  // %/s at full throttle
  maxDamage: 100,
  turnRate: 0.55,      // heading rate per radian of bank, scaled by speed
};

export function newPlane() {
  return {
    x: 0, y: 64, z: 860,          // start lagoon, south of ring 1
    heading: 0, pitch: 0.02, roll: 0,
    speed: 46, throttle: 0.62,
    fuel: 100, damage: 0,
    verticalSpeed: 0, onWater: false, landed: false,
    flaps: false, gearDown: false,
    sinkAtTouch: 0, alignAtTouch: 0, flareAtTouch: 0,
    lastDamageAt: 0,
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// input: { pitch: -1..1 (pull up positive), roll: -1..1, throttleDelta, brake }
// Returns an event string ('stall' | 'karst' | 'hard-landing' | 'splashdown' | null).
export function stepFlight(plane, input, world, dt, time) {
  // Throttle.
  plane.throttle = clamp(plane.throttle + (input.throttleDelta || 0) * dt, 0, 1);
  if (input.brake) plane.throttle = Math.max(0, plane.throttle - 0.8 * dt);

  // Pitch and roll answer at every speed, but sluggish near stall.
  const authority = plane.speed < PLANE.stallSpeed ? 0.45 : 1;
  const targetPitch = clamp((input.pitch || 0) * 0.30, -0.22, 0.34) * authority;
  const targetRoll = clamp((input.roll || 0) * 0.85, -0.85, 0.85) * authority;
  plane.pitch += (targetPitch - plane.pitch) * Math.min(1, 3.2 * dt);
  plane.roll += (targetRoll - plane.roll) * Math.min(1, 3.8 * dt);

  // Coordinated turn: banking right turns the nose right (heading grows).
  const turn = Math.sin(plane.roll) * 9.81 / Math.max(18, plane.speed);
  plane.heading += turn * dt;

  // Speed chases the throttle, drag grows with the square of speed.
  const targetSpeed = 24 + plane.throttle * 58;
  const accel = plane.onWater ? 6 : 9;
  plane.speed += clamp(targetSpeed - plane.speed, -accel * dt, accel * dt);
  if (plane.pitch > 0.12) plane.speed -= plane.pitch * 14 * dt; // climbing costs speed
  if (plane.pitch < -0.1) plane.speed += -plane.pitch * 10 * dt; // diving buys it

  // Lift: level flight needs speed; below stall she sinks, hard.
  const liftFactor = clamp(plane.speed / PLANE.stallSpeed, 0, 1.25);
  let vs = plane.speed * Math.sin(plane.pitch) * liftFactor;
  if (plane.speed < PLANE.stallSpeed) vs -= (PLANE.stallSpeed - plane.speed) * 0.55;
  if (plane.onWater && plane.speed < 30) vs = 0;
  plane.verticalSpeed = vs;
  plane.y += vs * dt;

  // Position from heading and speed.
  const fx = Math.sin(plane.heading), fz = -Math.cos(plane.heading);
  plane.x += fx * plane.speed * dt;
  plane.z += fz * plane.speed * dt;

  // Fuel burns with throttle — the tank is the mission.
  const burn = PLANE.fuelBurnIdle + (PLANE.fuelBurnFull - PLANE.fuelBurnIdle) * plane.throttle * plane.throttle;
  plane.fuel = Math.max(0, plane.fuel - burn * dt);
  if (plane.fuel <= 0 && plane.throttle > 0) plane.throttle = 0; // flameout: glide

  return null;
}

// ---------------------------------------------------------------------------
// Water, karsts, and damage — the parts of flying that bite back
// ---------------------------------------------------------------------------

// Water contact. Returns 'splashdown' (a survivable touchdown),
// 'hard-landing' (damage, but she floats), or 'capsize' (she does not).
export function stepWater(plane, dt, time) {
  if (plane.y > 1.2) { plane.onWater = false; return null; }
  const sink = -plane.verticalSpeed;
  const wasFlying = !plane.onWater;
  plane.onWater = true;
  plane.y = Math.max(0.4, plane.y);
  if (wasFlying) {
    plane.sinkAtTouch = sink;
    plane.alignAtTouch = Math.abs(Math.sin(plane.heading - 0)) * 57.3;
    plane.flareAtTouch = plane.pitch;
    plane.landed = true;
    if (sink > 7.5 || plane.speed > 62) {
      plane.damage = Math.min(PLANE.maxDamage, plane.damage + 55);
      return 'capsize';
    }
    if (sink > 3.4 || plane.speed > 48) {
      plane.damage = Math.min(PLANE.maxDamage, plane.damage + 18);
      return 'hard-landing';
    }
    return 'splashdown';
  }
  // Floating: drag bleeds speed, waves rock the hull.
  plane.speed = Math.max(0, plane.speed - 14 * dt);
  plane.pitch *= 0.9;
  plane.roll = Math.sin(time * 0.8) * 0.03;
  return null;
}

// Karst strike: a tower is stone, the hull is not. Returns 'karst' on impact.
export function checkKarstStrike(plane, world, time) {
  if (plane.y < 4) return null;
  for (const t of world.karsts) {
    const dx = plane.x - t.x, dz = plane.z - t.z;
    const dist = Math.hypot(dx, dz);
    if (dist < t.r * 0.92 && plane.y < t.h) {
      if (time - plane.lastDamageAt < 1.2) return null;
      plane.lastDamageAt = time;
      plane.damage = Math.min(PLANE.maxDamage, plane.damage + 30);
      plane.speed *= 0.7; // a graze slows her; it does not stop her dead
      return 'karst';
    }
  }
  return null;
}

// Squall turbulence shakes the airframe and costs a little damage over time.
export function stepSquallDamage(plane, inSquall, dt, time) {
  if (!inSquall) return 0;
  const shake = (Math.sin(time * 7.3) + Math.sin(time * 13.1)) * 0.5;
  plane.roll += shake * 0.05 * dt * 60 * 0.016;
  plane.damage = Math.min(PLANE.maxDamage, plane.damage + 0.5 * dt); // 0.5%/s: the squall hurts, it does not kill by itself
  return shake;
}

export function knots(ms) { return ms * 1.94384; }
export function feet(m) { return m * 3.28084; }
export function isStalled(plane) { return plane.speed < PLANE.stallSpeed && !plane.onWater; }
export function isDead(plane) { return plane.damage >= PLANE.maxDamage; }

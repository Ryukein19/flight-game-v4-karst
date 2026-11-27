// flight-model.js — the KARST VIPER K-2's flight and deck physics.
// One job: how the fighter moves, burns fuel, takes damage, and traps.
// Speeds in m/s internally; the HUD shows knots and feet.
// A jet is not a seaplane: she stalls faster, turns on G, and the
// afterburner is the fuel decision — full burner empties the tank in
// under a minute. Throttle discipline is the game: cruise sips, burner
// gulps, and a careless route does not have the fuel.

export const PLANE = {
  stallSpeed: 40,      // m/s — below this the wing gives up and she sinks
  maxSpeed: 125,       // m/s at full throttle, level
  cruiseSpeed: 78,
  fuelCapacity: 100,
  fuelBurnIdle: 0.12,  // %/s at idle
  fuelBurnFull: 0.62,  // %/s at full throttle without burner
  afterburnerBurn: 1.3, // extra %/s at full burner (throttle > 0.85)
  maxDamage: 100,
  turnRate: 0.55,      // heading rate per radian of bank, scaled by speed
  gLimit: 3.0,         // a fighter pulls G; the turn is sin(roll) * g * 9.81 / speed
};

export function newPlane() {
  return {
    x: 0, y: 64, z: 860,          // start lagoon, south of ring 1
    heading: 0, pitch: 0.02, roll: 0,
    speed: 62, throttle: 0.55,
    fuel: 100, damage: 0,
    verticalSpeed: 0, onWater: false, onDeck: false, landed: false,
    flaps: false, gearDown: false,
    sinkAtTouch: 0, alignAtTouch: 0, flareAtTouch: 0,
    lastDamageAt: 0,
  };
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

// input: { pitch: -1..1 (pull up positive), roll: -1..1, throttleDelta, brake }
// Returns an event string ('stall' | 'karst' | 'hard-landing' | 'trap' | null).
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

  // Coordinated turn: banking turns the nose, and a fighter pulls G doing
  // it — the turn rate is sin(roll) * g * 9.81 / speed.
  const turn = Math.sin(plane.roll) * 9.81 * PLANE.gLimit / Math.max(18, plane.speed);
  plane.heading += turn * dt;

  // Speed chases the throttle, drag grows with the square of speed.
  const targetSpeed = 30 + plane.throttle * 95;
  const accel = plane.onDeck ? 6 : 9;
  plane.speed += clamp(targetSpeed - plane.speed, -accel * dt, accel * dt);
  if (plane.pitch > 0.12) plane.speed -= plane.pitch * 14 * dt; // climbing costs speed
  if (plane.pitch < -0.1) plane.speed += -plane.pitch * 10 * dt; // diving buys it

  // Lift: level flight needs speed; below stall she sinks, hard.
  const liftFactor = clamp(plane.speed / PLANE.stallSpeed, 0, 1.25);
  let vs = plane.speed * Math.sin(plane.pitch) * liftFactor;
  if (plane.speed < PLANE.stallSpeed) vs -= (PLANE.stallSpeed - plane.speed) * 0.55;
  if (plane.onDeck) vs = 0;
  plane.verticalSpeed = vs;
  plane.y += vs * dt;

  // Position from heading and speed.
  const fx = Math.sin(plane.heading), fz = -Math.cos(plane.heading);
  plane.x += fx * plane.speed * dt;
  plane.z += fz * plane.speed * dt;

  // Fuel burns with throttle — and the burner burns it all. Cruise sips;
  // full afterburner empties the tank in under a minute. The tank is the
  // mission.
  let burn = PLANE.fuelBurnIdle + (PLANE.fuelBurnFull - PLANE.fuelBurnIdle) * plane.throttle * plane.throttle;
  if (plane.throttle > 0.85) burn += PLANE.afterburnerBurn * (plane.throttle - 0.85) / 0.15;
  plane.fuel = Math.max(0, plane.fuel - burn * dt);
  if (plane.fuel <= 0 && plane.throttle > 0) plane.throttle = 0; // flameout: glide

  return null;
}

// ---------------------------------------------------------------------------
// Deck, water, karsts, and damage — the parts of flying that bite back
// ---------------------------------------------------------------------------

// Carrier-deck trap. The deck is a rectangle aligned north-south
// (heading 0), length along z, width along x, at deckY above the water.
// Returns 'trap' (clean arrestor landing), 'hard-landing' (damage, but
// the hook held), or 'deck-crash' (too fast or too steep — she does not
// trap). Called before stepWater: over the deck, the deck owns the touch.
export function stepDeck(plane, world, dt) {
  const c = world.carrier;
  const dx = plane.x - c.x, dz = plane.z - c.z;
  if (Math.abs(dx) > c.width / 2 || Math.abs(dz) > c.length / 2) return null;
  if (plane.y > c.deckY + 0.6) return null;
  const sink = -plane.verticalSpeed;
  const wasFlying = !plane.onDeck;
  plane.onDeck = true;
  plane.y = Math.max(c.deckY, plane.y);
  if (wasFlying) {
    plane.sinkAtTouch = sink;
    plane.alignAtTouch = Math.abs(Math.sin(plane.heading - 0)) * 57.3;
    plane.flareAtTouch = plane.pitch;
    plane.landed = true;
    if (sink > 7.5 || plane.speed > 85) {
      plane.damage = PLANE.maxDamage;
      return 'deck-crash';
    }
    if (sink > 3.4 || plane.speed > 66) {
      plane.damage = Math.min(PLANE.maxDamage, plane.damage + 18);
      return 'hard-landing';
    }
    return 'trap';
  }
  // Rolling on the deck: the arrestor wire bleeds speed fast.
  plane.speed = Math.max(0, plane.speed - 40 * dt);
  plane.pitch *= 0.9;
  return null;
}

// Water contact. A fighter does not land on water — she ditches, and a
// ditch ends the sortie. Returns 'ditch' on first contact, null otherwise.
// (The old seaplane floated; the Viper does not.)
export function stepWater(plane, dt, time) {
  if (plane.y > 1.2 || plane.onDeck) return null;
  plane.damage = PLANE.maxDamage;
  return 'ditch';
}

// Karst strike: a tower is stone, the airframe is not. Returns 'karst' on impact.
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
export function isStalled(plane) { return plane.speed < PLANE.stallSpeed && !plane.onWater && !plane.onDeck; }
export function isDead(plane) { return plane.damage >= PLANE.maxDamage; }

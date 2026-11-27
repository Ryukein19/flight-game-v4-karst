// diag-final.mjs — simulate the medevac final in node (no browser) and
// log the pilot's pitch, the plane's vs, and altitude every 0.5 s.
import { newPlane, stepFlight, PLANE } from '../game/src/flight-model.js';
import { buildWorld } from '../game/src/karst-terrain.js';
import { newMission, missionTarget } from '../game/src/missions.js';
import { autopilotInput } from '../game/src/shots.js';
import { newWeather, windDrift } from '../game/src/weather-squall.js';

const world = buildWorld();
const mission = newMission('medevac', world);
const plane = newPlane();
plane.x = 0; plane.y = 95; plane.z = -1980; plane.heading = 0;
plane.speed = 65; plane.throttle = 0.55; plane.fuel = 34; plane.damage = 6;
const weather = newWeather('night');
const state = { plane, world, mission, weather, ringLock: null, autopilot: true };

const dt = 1 / 60;
let t = 0;
let lastLog = -1;
while (t < 30) {
  const input = autopilotInput(state, dt);
  // Mirror main.js: crosswind on the carrier final (medevac only).
  const dC = Math.hypot(plane.x - world.carrier.x, plane.z - world.carrier.z);
  if (dC < 500 && !plane.onDeck) plane.x += 3.0 * dt;
  stepFlight(plane, input, world, dt, t);
  windDrift(weather, plane, dt);
  t += dt;
  if (Math.floor(t * 2) !== lastLog) {
    lastLog = Math.floor(t * 2);
    const tgt = missionTarget(mission, world, plane);
    const dist = Math.hypot(tgt.x - plane.x, tgt.z - plane.z);
    console.log(`t=${t.toFixed(1)} y=${plane.y.toFixed(1)} z=${plane.z.toFixed(0)} x=${plane.x.toFixed(0)} spd=${plane.speed.toFixed(0)} pitchIn=${input.pitch.toFixed(3)} pitch=${plane.pitch.toFixed(3)} vs=${plane.verticalSpeed.toFixed(2)} thr=${plane.throttle.toFixed(2)} dist=${dist.toFixed(0)} kind=${tgt.kind}`);
  }
  if (plane.onDeck || plane.y <= 4.6 && Math.abs(plane.x) < 23 && Math.abs(plane.z + 2920) < 120) {
    console.log(`TRAP? onDeck=${plane.onDeck} y=${plane.y.toFixed(1)} x=${plane.x.toFixed(0)} z=${plane.z.toFixed(0)} t=${t.toFixed(1)}`);
    break;
  }
  if (plane.y < 1.2) { console.log(`DITCH t=${t.toFixed(1)}`); break; }
}

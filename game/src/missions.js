// missions.js — the four missions, four different verbs, one fighter.
// 1. Dawn Canyon Run: thread 8 rings between the karsts at speed, mark
//    the 3 checkpoints with a low pass, then trap aboard the carrier.
//    Afterburner burns the tank — speed is the decision.
// 2. Squall Rescue: reach the distressed boat in the squall, drop a
//    supply pod on the marker (SPACE), then return and trap aboard the
//    carrier. A fighter cannot water-land; the pod is the rescue.
// 3. Night Carrier Recovery: after dark, one tank of fuel, trap on the
//    lit carrier deck using only PAPI lights and the landing light.
//    A direct approach or you do not make it.
// One job: what the sortie is, where the next waypoint is, and when an
// objective is done. Every mission ends with a carrier trap — that is
// where the scored landing debrief comes from.

export const MISSION_DEFS = {
  mail: {
    name: 'Dawn Canyon Run',
    shortName: 'Canyon Run',
    banner: 'HA LONG BAY — DAWN CANYON RUN: 8 rings, 3 checkpoints, 85% fuel, beat the clock',
    briefing: 'Thread the rings between the karsts at speed, mark the three checkpoints with a low pass, and trap aboard the carrier. You start on 85% fuel and the clock pays for speed — afterburner burns the tank.',
  },
  rescue: {
    name: 'Squall Rescue',
    shortName: 'Squall Rescue',
    banner: 'SQUALL RESCUE — the boat is drifting in the weather, drop the pod on the move',
    briefing: 'A fishing boat is in distress inside the squall — and she is drifting with the wind, so the marker moves. Drop the supply pod on her with SPACE, then return and trap aboard the carrier.',
  },
  medevac: {
    name: 'Night Carrier Recovery',
    shortName: 'Carrier Recovery',
    banner: 'NIGHT CARRIER RECOVERY — one tank of fuel, crosswind on final, trap on the lit deck',
    briefing: 'After dark, one tank of fuel, and a crosswind pushing you off the centreline on final. Trap on the lit carrier deck using only the PAPI lights and your landing light. A direct approach or you do not make it.',
  },
  intercept: {
    name: 'Scramble Intercept',
    shortName: 'Intercept',
    banner: 'SCRAMBLE INTERCEPT — shadow the intruder drone, then trap aboard',
    briefing: 'An unidentified drone is crossing the bay. Scramble, close on her, and shadow her inside 150 m for 5 seconds — no weapons, a peacetime intercept. Then return and trap aboard the carrier.',
  },
};

export function newMission(id, world) {
  // Reset the world for a fresh sortie.
  for (const r of world.rings) r.passed = false;
  for (const v of world.villages) v.delivered = false;
  world.boat.rescued = false;
  return {
    id,
    name: MISSION_DEFS[id].name,
    shortName: MISSION_DEFS[id].shortName,
    banner: MISSION_DEFS[id].banner,
    briefing: MISSION_DEFS[id].briefing,
    clock: 0, score: 0,
    stage: 0,           // mission-specific stage counter
    ringsPassed: 0, checkpoints: 0,
    raftDropped: false, raftOnTarget: false,
    shadowTime: 0, shadowed: false, // intercept: seconds inside 150 m
    goAround: false,    // set when the jet overflies the deck — re-enter from the south
    complete: false, completeText: '',
    events: [],
  };
}

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

function distXZ(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// The carrier deck as a target: the trap point, on the deck centreline.
// If the jet has overflown the deck (north of it, still flying), do not
// steer at the deck centre — that turns her southbound into the deck and
// she orbits until she ditches. Fly back to a re-entry point south of
// the carrier and come in northbound again, the way a carrier pattern
// works. The flag clears only once she is on the re-entry point AND
// pointed north: clearing it while she is still flying south would hand
// her a 180-degree turn on the threshold, and the swing throws her
// hundreds of metres off the centreline.
function deckTarget(world, m, plane, label) {
  const c = world.carrier;
  if (m.goAround) {
    const re = { x: 0, y: 60, z: c.z + 520 };
    if (Math.hypot(plane.x - re.x, plane.z - re.z) < 150 && Math.abs(wrapAngle(plane.heading)) < 0.7) m.goAround = false;
    else return { x: re.x, y: re.y, z: re.z, label: 'GO AROUND — RE-ENTER FROM THE SOUTH', kind: 'reentry' };
  }
  if (plane.z < c.z - 130 && plane.y > c.deckY + 8 && !plane.onDeck) {
    m.goAround = true;
    return { x: 0, y: 60, z: c.z + 520, label: 'GO AROUND — RE-ENTER FROM THE SOUTH', kind: 'reentry' };
  }
  return { x: c.x, y: c.deckY, z: c.z, label: label || 'TRAP ON THE CARRIER', kind: 'deck' };
}

// The next waypoint the pilot (and the autopilot) should fly to.
export function missionTarget(m, world, plane) {
  if (m.id === 'mail') {
    const nextRing = world.rings.find((r) => !r.passed);
    if (nextRing) return { x: nextRing.x, y: nextRing.y, z: nextRing.z, label: `RING ${nextRing.index + 1}/8`, kind: 'ring' };
    const nextVillage = world.villages.find((v) => !v.delivered);
    if (nextVillage) return { x: nextVillage.x, y: 25, z: nextVillage.z, label: `CHECKPOINT — ${nextVillage.name}`, kind: 'village' };
    return deckTarget(world, m, plane);
  }
  if (m.id === 'rescue') {
    if (!m.raftDropped) return { x: world.boat.x, y: 55, z: world.boat.z, label: 'SOS BOAT — DROP POD (SPACE)', kind: 'boat' };
    return deckTarget(world, m, plane, 'POD DOWN — RETURN, TRAP ON THE CARRIER');
  }
  if (m.id === 'intercept') {
    if (!m.shadowed) {
      const d = world.drone;
      // Lead the target: aim 2 s ahead of her, so the pilot flies to
      // where she will be, not where she was.
      return { x: d.x + d.vx * 2, y: d.y, z: d.z + d.vz * 2, label: 'INTRUDER DRONE — SHADOW 5s INSIDE 150 m', kind: 'drone' };
    }
    return deckTarget(world, m, plane, 'INTRUDER SHADOWED — RETURN, TRAP ON THE CARRIER');
  }
  // carrier recovery: straight in to the deck centreline.
  return deckTarget(world, m, plane);
}

// ---------------------------------------------------------------------------
// Objective checks — called every frame while flying
// ---------------------------------------------------------------------------

// `events` collects strings the game shows as toasts: 'ring', 'mail',
// 'raft', 'rescue', 'landed', 'complete'. `landedInfo` is passed on the
// frame a deck trap happens (from stepDeck in flight-model.js).
export function updateMission(m, world, plane, dt, landedInfo) {
  m.clock += dt;
  const events = [];
  // The distressed boat drifts with the squall wind — about 1.5 m/s
  // downwind — so the drop marker moves while the pilot flies to it.
  // The squall cell follows her: the weather is over the boat.
  if (m.id === 'rescue' && !world.boat.rescued) {
    world.boat.x += 0.72 * dt;
    world.boat.z += 1.32 * dt;
    world.squall.x = world.boat.x;
    world.squall.z = world.boat.z;
  }
  // The intruder drone patrols her leg whatever the mission — the bay
  // is alive, not a backdrop. She ping-pongs the leg.
  if (world.drone) {
    const d = world.drone;
    d.x += d.vx * dt;
    d.z += d.vz * dt;
    const lx = d.bx - d.ax, lz = d.bz - d.az;
    const len2 = lx * lx + lz * lz;
    let t = ((d.x - d.ax) * lx + (d.z - d.az) * lz) / len2;
    if (t > 1 || t < 0) {
      d.vx = -d.vx; d.vz = -d.vz;
      t = Math.max(0, Math.min(1, t));
      d.x = d.ax + lx * t; d.z = d.az + lz * t;
    }
  }
  // A missed pod can be dropped again: once the plane is clear of the
  // boat, re-arm the drop so the pilot gets another pass at the marker.
  if (m.id === 'rescue' && m.raftDropped && !m.raftOnTarget && distXZ(plane, world.boat) > 300) {
    m.raftDropped = false;
  }
  if (m.id === 'mail') {
    for (const r of world.rings) {
      if (!r.passed && dist3(plane, r) < r.radius + 4) {
        r.passed = true;
        m.ringsPassed++;
        m.score += 150;
        events.push('ring');
      }
    }
    for (const v of world.villages) {
      if (!v.delivered && distXZ(plane, v) < 70 && plane.y < 48) {
        v.delivered = true;
        m.checkpoints++;
        m.score += 250;
        events.push('mail');
      }
    }
    if (m.ringsPassed === 8 && m.checkpoints === 3 && landedInfo && distXZ(plane, world.carrier) < 130) {
      m.complete = true;
      m.completeText = 'CANYON RUN COMPLETE — every checkpoint marked, trapped aboard';
      m.score += 400;
      // The clock pays for speed: par is 150 s, two points a second
      // under it, capped at +200. Cruise is safe; burner is fast.
      const timeBonus = Math.min(200, Math.max(0, Math.round((150 - m.clock) * 2)));
      m.score += timeBonus;
      m.timeBonus = timeBonus;
      events.push('complete');
    }
  } else if (m.id === 'rescue') {
    if (m.raftDropped && m.raftOnTarget && landedInfo && distXZ(plane, world.carrier) < 130) {
      world.boat.rescued = true;
      m.complete = true;
      m.completeText = 'POD DELIVERED — the crew has supplies, Viper aboard';
      m.score += 600;
      events.push('complete');
    }
  } else if (m.id === 'medevac') {
    if (landedInfo && distXZ(plane, world.carrier) < 130) {
      m.complete = true;
      m.completeText = 'RECOVERY COMPLETE — trapped aboard, one tank to spare';
      m.score += 500;
      events.push('complete');
    }
  } else if (m.id === 'intercept') {
    // Shadow the drone: stay inside 150 m for 5 continuous seconds.
    // Break the bubble and the clock resets — an overshoot costs the
    // whole shadow, so the approach is a speed match, not a flyby.
    if (!m.shadowed) {
      if (dist3(plane, world.drone) < 150) {
        m.shadowTime += dt;
        if (m.shadowTime >= 5) {
          m.shadowed = true;
          m.score += 400;
          events.push('shadow');
        }
      } else {
        m.shadowTime = 0;
      }
    }
    if (m.shadowed && landedInfo && distXZ(plane, world.carrier) < 130) {
      m.complete = true;
      m.completeText = 'INTERCEPT COMPLETE — intruder shadowed, Viper aboard';
      m.score += 500;
      events.push('complete');
    }
  }
  return events;
}

// The pod drop: only counts if the plane is over the marker.
export function dropRaft(m, world, plane) {
  if (m.id !== 'rescue' || m.raftDropped) return null;
  const d = distXZ(plane, world.boat);
  m.raftDropped = true;
  if (d < 130 && plane.y < 120) {
    m.raftOnTarget = true;
    m.score += 300;
    world.boat.raft = { x: plane.x, z: plane.z }; // the pod, floating where it fell
    return 'raft';
  }
  return 'raft-miss';
}

export function missionProgress(m, world) {
  if (m.id === 'mail') return `${m.ringsPassed}/8 RINGS • ${m.checkpoints}/3 CHECKPOINTS`;
  if (m.id === 'rescue') return m.raftDropped ? (world.boat.rescued ? 'CREW SUPPLIED' : 'RETURN TO CARRIER') : 'REACH THE SOS BOAT';
  if (m.id === 'intercept') {
    if (m.complete) return 'ABOARD THE CARRIER';
    if (m.shadowed) return 'INTRUDER SHADOWED — RETURN TO CARRIER';
    return `SHADOW ${Math.min(5, Math.floor(m.shadowTime))}/5s`;
  }
  return m.complete ? 'ABOARD THE CARRIER' : 'TRAP ON THE LIT DECK';
}

export function checklistLines(m, papi) {
  if (m.id === 'mail') {
    // Five lines, not twelve: rings as one summary line, so the panel fits.
    const lines = [[m.ringsPassed === 8, `Rings ${m.ringsPassed} / 8`]];
    for (const v of m._villages || []) lines.push([v.delivered, `Checkpoint — ${v.name}`]);
    lines.push([m.complete, 'Trap on the carrier']);
    return lines;
  }
  if (m.id === 'rescue') {
    return [
      [m.raftDropped, 'Reach the SOS boat'],
      [m.raftDropped && m.raftOnTarget, 'Drop pod on the marker'],
      [m.complete, 'Trap on the carrier'],
    ];
  }
  if (m.id === 'intercept') {
    return [
      [m.shadowTime > 0 || m.shadowed, 'Close on the intruder'],
      [m.shadowed, 'Shadow 5s inside 150 m'],
      [m.complete, 'Trap on the carrier'],
    ];
  }
  // The PAPI line shows the actual glidepath read — the same value the
  // HUD mini-array draws (live while flying, frozen after the trap) —
  // never a hardcoded claim. Ticked only when the read is on glidepath
  // (2 red + 2 white); a 1-red final is slightly high, and the line
  // says so instead of pretending otherwise. The fallback fires only
  // when no read is supplied (no such caller in the game).
  const papiLine = typeof papi === 'number'
    ? [papi === 2, `PAPI: ${papi} red + ${4 - papi} white`]
    : [true, 'PAPI: 2 red + 2 white'];
  return [
    [m.complete, 'Trap on the lit deck'],
    papiLine,
    [true, 'Landing light on (F)'],
  ];
}

// The checklist needs the village states; attach them when building lines.
export function attachVillages(m, world) { m._villages = world.villages; }

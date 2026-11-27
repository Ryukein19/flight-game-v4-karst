// missions.js — the three missions, three different verbs.
// 1. Dawn Mail Run: thread 8 rings, deliver mail to 3 floating villages,
//    then bring her home to the dock. Precision flying; speed burns the tank.
// 2. Squall Rescue: reach the distressed boat in the squall, drop a life
//    raft on the marker (SPACE), then land on the water beside it.
// 3. Night Medevac: after dark, one tank of fuel, land on the lit dock using
//    only PAPI lights and the landing light. A direct approach or you do not
//    make it.
// One job: what the sortie is, where the next waypoint is, and when an
// objective is done.

export const MISSION_DEFS = {
  mail: {
    name: 'Dawn Mail Run',
    shortName: 'Mail Run',
    banner: 'HA LONG BAY — DAWN MAIL RUN: 8 rings, 3 villages, one tank of fuel',
    briefing: 'Thread the rings between the karsts, drop mail at the three floating villages, and land at the dock. Fast through the rings burns the tank.',
  },
  rescue: {
    name: 'Squall Rescue',
    shortName: 'Squall Rescue',
    banner: 'SQUALL RESCUE — a fishing boat is going down in the weather',
    briefing: 'A fishing boat is in distress inside the squall. Fly through or around the weather, drop the life raft on the marker with SPACE, then land on the water beside her.',
  },
  medevac: {
    name: 'Night Medevac',
    shortName: 'Night Medevac',
    banner: 'NIGHT MEDEVAC — one tank of fuel, land on the lit dock',
    briefing: 'After dark, one tank of fuel. Land on the lit floating dock using only the PAPI lights and your landing light. A direct approach or you do not make it.',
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
    ringsPassed: 0, deliveries: 0,
    raftDropped: false, raftOnTarget: false,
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

// The next waypoint the pilot (and the autopilot) should fly to.
export function missionTarget(m, world, plane) {
  if (m.id === 'mail') {
    const nextRing = world.rings.find((r) => !r.passed);
    if (nextRing) return { x: nextRing.x, y: nextRing.y, z: nextRing.z, label: `RING ${nextRing.index + 1}/8`, kind: 'ring' };
    const nextVillage = world.villages.find((v) => !v.delivered);
    if (nextVillage) return { x: nextVillage.x, y: 25, z: nextVillage.z, label: `MAIL — ${nextVillage.name}`, kind: 'village' };
    return { x: world.dock.x, y: 8, z: world.dock.z + 120, label: 'LAND AT THE DOCK', kind: 'dock' };
  }
  if (m.id === 'rescue') {
    if (!m.raftDropped) return { x: world.boat.x, y: 55, z: world.boat.z, label: 'SOS BOAT — DROP RAFT (SPACE)', kind: 'boat' };
    if (!world.boat.rescued) {
      // Two-stage landing: first fly 500 m past the boat to the north
      // (the pilot is already heading that way), turn around slow, then
      // fly the final south to the water beside her. Aiming straight at
      // the landing point from the drop makes a 1 km orbit that never
      // converges — the turn at 50 m/s is wider than the pattern.
      const dBoat = Math.hypot(plane.x - world.boat.x, plane.z - world.boat.z);
      if (dBoat > 350) return { x: world.boat.x, y: 45, z: world.boat.z - 500, label: 'CIRCUIT — FLY PAST, TURN, LAND', kind: 'boat' };
      return { x: world.boat.x, y: 8, z: world.boat.z + 90, label: 'LAND BESIDE THE BOAT', kind: 'dock' };
    }
    return { x: world.dock.x, y: 12, z: world.dock.z + 420, label: 'CREW SAFE — RETURN TO DOCK', kind: 'dock' };
  }
  // medevac: straight in to the water 150 m south of the dock — close
  // enough to complete, far enough that the lit dock and PAPI stay in
  // frame ahead of the plane instead of hiding behind it.
  return { x: world.dock.x, y: 8, z: world.dock.z + 150, label: 'LAND ON THE LIT DOCK', kind: 'dock' };
}

// ---------------------------------------------------------------------------
// Objective checks — called every frame while flying
// ---------------------------------------------------------------------------

// `events` collects strings the game shows as toasts: 'ring', 'mail',
// 'raft', 'rescue', 'landed', 'complete'. `landedInfo` is passed on the
// frame a water touchdown happens (from stepWater in flight-model.js).
export function updateMission(m, world, plane, dt, landedInfo) {
  m.clock += dt;
  const events = [];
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
        m.deliveries++;
        m.score += 250;
        events.push('mail');
      }
    }
    if (m.ringsPassed === 8 && m.deliveries === 3 && landedInfo && distXZ(plane, world.dock) < 260) {
      m.complete = true;
      m.completeText = 'MAIL RUN COMPLETE — every village has its mail';
      m.score += 400;
      events.push('complete');
    }
  } else if (m.id === 'rescue') {
    if (m.raftDropped && !world.boat.rescued && landedInfo && distXZ(plane, world.boat) < 170) {
      world.boat.rescued = true;
      m.complete = true;
      m.completeText = 'CREW ABOARD — the fishing crew is safe';
      m.score += 600;
      events.push('complete');
    }
  } else if (m.id === 'medevac') {
    if (landedInfo && distXZ(plane, world.dock) < 240) {
      m.complete = true;
      m.completeText = 'MEDEVAC COMPLETE — patient aboard, dock reached';
      m.score += 500;
      events.push('complete');
    }
  }
  return events;
}

// The raft drop: only counts if the plane is over the marker.
export function dropRaft(m, world, plane) {
  if (m.id !== 'rescue' || m.raftDropped) return null;
  const d = distXZ(plane, world.boat);
  m.raftDropped = true;
  if (d < 130 && plane.y < 120) {
    m.raftOnTarget = true;
    m.score += 300;
    world.boat.raft = { x: plane.x, z: plane.z }; // the raft, floating where it fell
    return 'raft';
  }
  return 'raft-miss';
}

export function missionProgress(m, world) {
  if (m.id === 'mail') return `${m.ringsPassed}/8 RINGS • ${m.deliveries}/3 VILLAGES`;
  if (m.id === 'rescue') return m.raftDropped ? (world.boat.rescued ? 'CREW SAFE' : 'RAFT DOWN — LAND BESIDE HER') : 'REACH THE SOS BOAT';
  return m.complete ? 'PATIENT ABOARD' : 'LAND ON THE LIT DOCK';
}

export function checklistLines(m) {
  if (m.id === 'mail') {
    // Five lines, not twelve: rings as one summary line, so the panel fits.
    const lines = [[m.ringsPassed === 8, `Rings ${m.ringsPassed} / 8`]];
    for (const v of m._villages || []) lines.push([v.delivered, `Mail — ${v.name}`]);
    lines.push([m.complete, 'Land at the dock']);
    return lines;
  }
  if (m.id === 'rescue') {
    return [
      [m.raftDropped, 'Reach the SOS boat'],
      [m.raftDropped && m.raftOnTarget, 'Drop raft on the marker'],
      [m.complete, 'Land beside the boat'],
    ];
  }
  return [
    [m.complete, 'Land on the lit dock'],
    [true, 'PAPI: 2 red + 2 white'],
    [true, 'Landing light on (F)'],
  ];
}

// The checklist needs the village states; attach them when building lines.
export function attachVillages(m, world) { m._villages = world.villages; }

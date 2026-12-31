// Walking: a body that climbs steps and slides along walls (Rapier), and people who find
// their own way and step around each other (Recast and Detour). Original Praxis code.
import {init, Crowd, NavMeshQuery} from '@recast-navigation/core';
import {generateSoloNavMesh} from '@recast-navigation/generators';

let ready;
export const loadRoutes = () => (ready ??= init());

export const PERSON = {radius: .28, height: 1.7, step: .22, pace: 1.35};
const CELL = .1, RISE = .05;

// A map of everywhere a person fits. Rebuild it when the building changes.
export function mapFloor({at, index}) {
  const made = generateSoloNavMesh(at, index, {
    cs: CELL, ch: RISE, walkableRadius: Math.ceil((PERSON.radius + .05) / CELL), walkableHeight: Math.ceil(PERSON.height / RISE),
    walkableClimb: Math.round(PERSON.step / RISE), walkableSlopeAngle: 40, minRegionArea: 40, mergeRegionArea: 80,
  });
  if (!made.success) throw new Error('No walkable floor: ' + made.error);
  const query = new NavMeshQuery(made.navMesh);
  return {
    navMesh: made.navMesh, query,
    // The way from a to b as corner points, or null when a wall is in the way of every route.
    route(a, b) {
      const from = query.findClosestPoint(a, {halfExtents: REACH}), to = query.findClosestPoint(b, {halfExtents: REACH});
      if (!from.success || !to.success || !from.polyRef || !to.polyRef) return null;
      const {success, path} = query.computePath(from.point, to.point); if (!success || !path.length) return null;
      const end = path[path.length - 1];
      return Math.hypot(end.x - to.point.x, end.z - to.point.z) < .2 ? path : null;
    },
    nearest(p) { const r = query.findClosestPoint(p, {halfExtents: REACH}); return r.success && r.polyRef ? r.point : null; },
    dispose() { query.destroy(); made.navMesh.destroy(); },
  };
}
const REACH = {x: .8, y: .8, z: .8};
export const lengthOf = path => path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.y - path[i].y, p.z - path[i].z), 0);

// Someone solid. `move` takes the step you want and gives the step the building allows.
export class Walker {
  constructor(R, world, {x, y, z}) {
    this.world = world; this.half = PERSON.height / 2; this.fall = 0;
    this.body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y + this.half + .02, z));
    this.collider = world.createCollider(R.ColliderDesc.capsule(this.half - PERSON.radius, PERSON.radius), this.body);
    this.control = world.createCharacterController(.02);
    this.control.enableAutostep(PERSON.step, .15, false); this.control.enableSnapToGround(PERSON.step);
    this.control.setMaxSlopeClimbAngle(40 * Math.PI / 180); this.control.setSlideEnabled(true);
    world.step();
  }
  get feet() { const t = this.body.translation(); return {x: t.x, y: t.y - this.half - .02, z: t.z}; }
  // `ignore(collider)` skips things that something else is already steering around.
  move(dx, dz, dt, ignore) {
    this.world.timestep = dt;
    this.fall = this.control.computedGrounded() ? 0 : this.fall - 9.81 * dt;
    this.control.computeColliderMovement(this.collider, {x: dx, y: this.fall * dt - .001, z: dz}, undefined, undefined, ignore && (c => !ignore(c)));
    const d = this.control.computedMovement(), t = this.body.translation();
    this.body.setNextKinematicTranslation({x: t.x + d.x, y: t.y + d.y, z: t.z + d.z}); this.world.step();
    return Math.hypot(d.x, d.z);
  }
  put({x, y, z}) { const t = {x, y: y + this.half + .02, z}; this.body.setTranslation(t, true); this.body.setNextKinematicTranslation(t); this.fall = 0; this.world.step(); }
}

// Visitors wander between places, stop to look, then choose somewhere else. `you` is an
// agent too, so they make room for you and a guided walk makes room for them.
export class Visitors {
  constructor(floor, {places, starts, you}) {
    this.places = places; this.crowd = new Crowd(floor.navMesh, {maxAgents: starts.length + 1, maxAgentRadius: .6}); this.floor = floor;
    const join = (p, pace) => this.crowd.addAgent(floor.nearest(p) ?? p, {radius: PERSON.radius, height: PERSON.height, maxSpeed: pace, maxAcceleration: 5, collisionQueryRange: 3, pathOptimizationRange: 9, separationWeight: 1.2});
    this.you = join(you, PERSON.pace);
    this.people = starts.map((s, i) => ({agent: join(s, .75 + (i * 7 % 5) * .09), wait: Math.max(0, s.wait ?? 0), goal: s.goal ?? i % places.length, seen: i, heading: s.heading ?? 0, still: 0}));
    for (const p of this.people) if (!p.wait) this.send(p);
  }
  send(p) {
    // People share a viewing spot by standing a little apart, not on one point.
    const spot = this.places[p.goal], a = p.seen * 2.4, to = this.floor.nearest({x: spot.x + Math.cos(a) * .75, y: spot.y, z: spot.z + Math.sin(a) * .75}) ?? spot;
    p.to = to; p.away = !this.floor.route(p.agent.position(), to); p.still = 0;
    if (p.away) { p.wait = 1.5; this.next(p); } else p.agent.requestMoveTarget(to);
  }
  next(p) { p.seen += 3; p.goal = (p.goal + 1 + p.seen % (this.places.length - 1)) % this.places.length; }
  update(dt) {
    this.crowd.update(dt);
    for (const p of this.people) {
      const at = p.agent.position(), v = p.agent.velocity(), speed = Math.hypot(v.x, v.z);
      if (p.wait > 0) { p.wait -= dt; if (!p.away) p.face = this.places[p.goal].look; if (p.wait <= 0) { this.next(p); this.send(p); } }
      else {
        p.still = speed < .12 ? p.still + dt : 0;
        if (Math.hypot(at.x - p.to.x, at.z - p.to.z) < .35 || p.still > 2.5) { p.agent.resetMoveTarget(); p.wait = 3 + p.seen % 5; p.away = false; }
      }
      const want = speed > .2 ? Math.atan2(-v.x, -v.z) : p.face ? Math.atan2(at.x - p.face.x, at.z - p.face.z) : p.heading;
      p.heading += Math.atan2(Math.sin(want - p.heading), Math.cos(want - p.heading)) * Math.min(1, dt * 5);
    }
  }
  // Where everyone is, so they can be put back after the map is rebuilt.
  snapshot() { return this.people.map(p => ({...p.agent.position(), goal: p.goal, wait: p.wait, heading: p.heading})); }
  // Follow the crowd's route to a point; `lead` says how fast and which way to go now.
  guide(to) { this.you.requestMoveTarget(to); }
  get lead() { return this.you.velocity(); }
  // Tell the crowd where you really are. This also cancels a guided route.
  sync(p) { this.you.teleport(p); }
  dispose() { this.crowd.destroy(); }
}

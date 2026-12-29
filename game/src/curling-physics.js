// Sheet physics: sliding stones, curl, sweeping, and stone-on-stone
// momentum where the boss stone's catalogue mass really counts.
export const SHEET = {
  halfWidth: 5.2, hackZ: 13.5, houseZ: -8, houseRadius: 2.25,
  buttonRadius: 0.32, backLineZ: -11.2, hogLineZ: 6.5, stoneRadius: 0.34,
};
export function makeStone(team, x, z, options = {}) {
  return {
    team, x, z, vx: 0, vz: 0, spin: 0,
    radius: options.radius ?? SHEET.stoneRadius,
    mass: options.mass ?? 1,
    boss: options.boss ?? null,
    friction: options.friction ?? 1,
    curlGrip: options.curlGrip ?? 1,
    moving: false, removed: false, trail: [],
  };
}
export function throwStone(stone, angle, power, curl) {
  const speed = 2.2 + power * 6.4;
  stone.vx = Math.sin(angle) * speed;
  stone.vz = -Math.cos(angle) * speed;
  stone.spin = curl;
  stone.moving = true;
  stone.trail = [];
}
export function stepPhysics(stones, dt, sweeping) {
  let anyMoving = false;
  for (const stone of stones) {
    if (stone.removed) continue;
    const speed = Math.hypot(stone.vx, stone.vz);
    if (speed > 0.02) {
      anyMoving = true;
      stone.moving = true;
      // Curl bends the line sideways, stronger as the stone slows.
      const curlForce = stone.spin * stone.curlGrip * 0.34 * Math.min(1, 1.6 / (speed + 0.4));
      const px = -stone.vz / speed, pz = stone.vx / speed;
      stone.vx += px * curlForce * dt;
      stone.vz += pz * curlForce * dt;
      // Sweeping polishes the ice: less friction, straighter line.
      const drag = (sweeping && stone.team === "us" ? 0.16 : 0.34) * stone.friction;
      const next = Math.max(0, speed - drag * dt * (1 + speed * 0.12));
      stone.vx *= next / speed;
      stone.vz *= next / speed;
      stone.x += stone.vx * dt;
      stone.z += stone.vz * dt;
      if (stone.trail.length === 0 || Math.hypot(stone.x - stone.trail[stone.trail.length - 1][0], stone.z - stone.trail[stone.trail.length - 1][1]) > 0.22) {
        stone.trail.push([stone.x, stone.z]);
        if (stone.trail.length > 90) stone.trail.shift();
      }
      if (Math.abs(stone.x) > SHEET.halfWidth + 0.6 || stone.z < SHEET.backLineZ - 1.4 || stone.z > SHEET.hackZ + 2) {
        stone.removed = true;
        stone.moving = false;
      }
    } else {
      stone.vx = 0; stone.vz = 0; stone.moving = false;
    }
  }
  collideStones(stones);
  return anyMoving;
}
export function collideStones(stones) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.removed || b.removed) continue;
      const dx = b.x - a.x, dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = a.radius + b.radius;
      if (dist === 0 || dist >= minDist) continue;
      const nx = dx / dist, nz = dz / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap; a.z -= nz * overlap;
      b.x += nx * overlap; b.z += nz * overlap;
      const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
      if (rel >= 0) continue;
      const restitution = 0.92;
      const impulse = -(1 + restitution) * rel / (1 / a.mass + 1 / b.mass);
      a.vx -= impulse / a.mass * nx; a.vz -= impulse / a.mass * nz;
      b.vx += impulse / b.mass * nx; b.vz += impulse / b.mass * nz;
      a.moving = b.moving = true;
      a.lastImpact = b.lastImpact = Math.abs(rel);
    }
  }
}
export function distanceToButton(stone) {
  return Math.hypot(stone.x, stone.z - SHEET.houseZ);
}
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((s) => !s.removed && distanceToButton(s) <= SHEET.houseRadius + s.radius)
    .sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inHouse.length === 0) return { team: null, points: 0 };
  const winner = inHouse[0].team;
  let points = 0;
  for (const stone of inHouse) {
    if (stone.team !== winner) break;
    points++;
  }
  return { team: winner, points };
}
// One scale for every distance the player reads: the house radius
// is a real curling house, 183 cm, so 1 sheet unit = 81.3 cm.
// bossToGoCm is signed: positive = still inside by that many cm,
// negative = out by that many cm. Position and number always agree.
export const CM_PER_UNIT = 183 / SHEET.houseRadius;
export function bossToGoCm(boss) {
  const edge = distanceToButton(boss) + boss.radius;
  return Math.round((SHEET.houseRadius - edge) * CM_PER_UNIT);
}
export function bossInsideHouseCm(boss) {
  return Math.max(0, bossToGoCm(boss));
}
// Where a boss sits when he is `toGoCm` from leaving: hard against
// the back edge of the house, so a hit pushes him straight out.
export function bossStartPosition(radius, toGoCm = 12) {
  const dist = SHEET.houseRadius - radius - toGoCm / CM_PER_UNIT;
  return { x: 0, z: SHEET.houseZ - dist };
}

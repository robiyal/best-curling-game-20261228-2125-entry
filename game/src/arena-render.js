// One-focus arena: pale ice, plain dark backdrop, a red volcanic
// giant at ~40% of screen height and the whole house in frame.
// No buildings, no crowd, no candy — Bara, the yellow stone and
// the arrow carry the picture.
import * as THREE from "three";
import { SHEET } from "./curling-physics.js";

function canvasTexture(draw, w = 512, h = 512) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
let seed = 1234567;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
const M = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });

function iceTexture() {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#e8f4f8"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7000; i++) {
      g.fillStyle = `rgba(150,190,210,${0.05 + rnd() * 0.12})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 2, 0, 7); g.fill();
    }
    for (let i = 0; i < 60; i++) {
      g.strokeStyle = `rgba(160,200,220,${0.12 + rnd() * 0.18})`;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      const x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      g.bezierCurveTo(x + 50 - rnd() * 100, y + 90, x + 70 - rnd() * 140, y + 190, x + 30 - rnd() * 60, y + 290);
      g.stroke();
    }
  }, 1024, 1024);
}
// Volcanic rock: dark red basalt split by glowing cracks.
function volcanicTexture() {
  return canvasTexture((g, w, h) => {
    g.fillStyle = "#b93a22"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `hsla(${6 + rnd() * 16},${55 + rnd() * 35}%,${24 + rnd() * 34}%,0.7)`;
      g.fillRect(rnd() * w, rnd() * h, 4, 4);
    }
    for (let i = 0; i < 22; i++) {
      g.strokeStyle = rnd() > 0.4 ? "rgba(255,122,26,0.95)" : "rgba(255,190,60,0.9)";
      g.lineWidth = 2.5 + rnd() * 3.5;
      g.shadowColor = "#ff7a1a"; g.shadowBlur = 9;
      g.beginPath();
      let x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += 52 - rnd() * 104; y += 26 + rnd() * 44; g.lineTo(x, y); }
      g.stroke();
    }
  }, 512, 512);
}
function graniteTexture(hue) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = `hsl(${hue},30%,46%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = `hsla(${hue},36%,${24 + rnd() * 52}%,0.65)`;
      g.fillRect(rnd() * w, rnd() * h, 3.4, 3.4);
    }
  }, 384, 384);
}

// Distant arena depth: tiered crowd silhouettes, light towers and
// pennant strings behind the house. All instanced/merged, no text.
function addBackdrop(scene) {
  const dummy = new THREE.Object3D();
  const crowdGeo = new THREE.SphereGeometry(0.34, 8, 6);
  const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const rows = 5, perRow = 46;
  const crowd = new THREE.InstancedMesh(crowdGeo, crowdMat, rows * perRow);
  const palette = [0x2a9d8f, 0xe9c46a, 0xe76f51, 0x457b9d, 0xf4f1de, 0x9b5de5];
  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < perRow; i++) {
      dummy.position.set(-17 + i * 0.74 + (r % 2) * 0.3, 1.5 + r * 0.95, -21 - r * 1.5);
      dummy.scale.set(1, 1.25, 1);
      dummy.updateMatrix();
      crowd.setMatrixAt(idx, dummy.matrix);
      crowd.setColorAt(idx, new THREE.Color(palette[(i + r * 3) % palette.length]));
      idx++;
    }
  }
  scene.add(crowd);
  const stand = new THREE.Mesh(new THREE.BoxGeometry(38, 6.5, 1.2), M(0x2a8ca3, 0.9));
  stand.position.set(0, 2.6, -24.5);
  scene.add(stand);
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 11, 8), M(0x33566b, 0.7));
    pole.position.set(side * 13.5, 5.5, -18);
    scene.add(pole);
    const lamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0xfff3b0 }),
    );
    lamp.position.set(side * 13.5, 11.2, -18);
    scene.add(lamp);
  }
  // Pennant string across the far end.
  const flagGeo = new THREE.ConeGeometry(0.42, 1.1, 3);
  const flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 25);
  for (let i = 0; i < 25; i++) {
    const t = i / 24;
    dummy.position.set(-15 + t * 30, 8.6 - Math.sin(t * Math.PI) * 1.1, -19.5);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.scale.set(1, 1, 0.25);
    dummy.updateMatrix();
    flags.setMatrixAt(i, dummy.matrix);
    flags.setColorAt(i, new THREE.Color(palette[i % palette.length]));
  }
  scene.add(flags);
}

export function createArena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  const scene = new THREE.Scene();
  // Bright controlled arena gradient: deep teal sky to warm horizon,
  // so the red giant and yellow stone still own the frame.
  scene.background = canvasTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#2e8fb0"); grad.addColorStop(0.45, "#7cc9d8");
    grad.addColorStop(0.78, "#f2c979"); grad.addColorStop(1, "#f7e3b0");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(255,244,200,0.9)";
    g.beginPath(); g.arc(w * 0.82, h * 0.2, 46, 0, Math.PI * 2); g.fill();
  }, 512, 512);
  scene.fog = new THREE.Fog(0x9fd3dd, 30, 78);
  const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 120);
  const arena = {
    renderer, scene, camera, shake: 0, framing: "game",
    camBase: new THREE.Vector3(0, 5.5, 0.9),
    camLook: new THREE.Vector3(0, 0.85, -8.35),
    expression: "smug", lastT: performance.now(),
  };
  camera.position.copy(arena.camBase);
  camera.lookAt(arena.camLook);
  const sun = new THREE.DirectionalLight(0xfff1d6, 3.6);
  sun.position.set(-7, 13, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -11; sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 12; sun.shadow.camera.bottom = -12;
  scene.add(sun, new THREE.HemisphereLight(0xeaf7ff, 0x8a6a4a, 1.25));
  const rim = new THREE.DirectionalLight(0xff8a4a, 0.55);
  rim.position.set(4, 5, -16);
  scene.add(rim);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshBasicMaterial({ color: 0x7fb8c4 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.24, -4);
  scene.add(floor);
  const iceTex = iceTexture();
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(SHEET.halfWidth * 2 + 1.6, 0.22, 30),
    new THREE.MeshStandardMaterial({ map: iceTex, bumpMap: iceTex, bumpScale: 0.35, roughness: 0.22, metalness: 0.06 }),
  );
  ice.position.set(0, -0.11, 0.5);
  ice.receiveShadow = true;
  scene.add(ice);
  addHouseRings(scene);
  addSheetLines(scene);
  // Bright arena boards + distant crowd/lights: depth planes that
  // stay behind the one focus. Instanced, no text to read.
  for (const side of [-1, 1]) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.05, 30), M(side < 0 ? 0x0e7c86 : 0xc93a2e, 0.75));
    board.position.set(side * (SHEET.halfWidth + 1.05), 0.52, 0.5);
    board.receiveShadow = true;
    scene.add(board);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 30), M(0xffd23c, 0.6));
    cap.position.set(side * (SHEET.halfWidth + 1.05), 1.1, 0.5);
    scene.add(cap);
  }
  addBackdrop(scene);
  arena.stoneGroup = new THREE.Group();
  arena.trailGroup = new THREE.Group();
  arena.laneGroup = new THREE.Group();
  scene.add(arena.stoneGroup, arena.trailGroup, arena.laneGroup);
  arena.arrow = makeArrow();
  arena.arrow.visible = false;
  scene.add(arena.arrow);
  arena.distanceLine = makeDistanceLine();
  arena.distanceLine.visible = false;
  scene.add(arena.distanceLine);
  arena.cracks = makeCracks();
  arena.cracks.visible = false;
  scene.add(arena.cracks);
  arena.shards = makeShards();
  scene.add(arena.shards.points);
  arena.sweepers = [makeSweeper(0x0e9aa7), makeSweeper(0xffd23c)];
  arena.sweepers.forEach((s) => scene.add(s.group));
  return arena;
}
export function setFraming(arena, framing) {
  arena.framing = framing;
  if (framing === "choose") {
    arena.camBase.set(0, 7.6, 3.2);
    arena.camLook.set(0, 0.2, -8.2);
  } else if (framing === "thumb") {
    arena.camBase.set(0, 5.6, 0.9);
    arena.camLook.set(0, 0.85, -8.5);
  } else {
    arena.camBase.set(0, 5.5, 0.9);
    arena.camLook.set(0, 0.85, -8.35);
  }
}
function addHouseRings(scene) {
  const tex = canvasTexture((g, w, h) => {
    const rings = [[1, "#f4f9fb"], [0.87, "#1f6fb2"], [0.63, "#f4f9fb"],
      [0.4, "#d62828"], [0.19, "#f4f9fb"], [0.12, "#d62828"]];
    for (const [f, c] of rings) {
      g.fillStyle = c;
      g.beginPath(); g.arc(w / 2, h / 2, (w / 2) * f, 0, 7); g.fill();
    }
  }, 512, 512);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(SHEET.houseRadius + 0.3, SHEET.houseRadius + 0.3, 0.07, 56),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 }));
  disc.position.set(0, 0.035, SHEET.houseZ);
  disc.receiveShadow = true;
  scene.add(disc);
}
function lineMesh(width, depth, x, z, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.045, depth), M(color, 0.55));
  mesh.position.set(x, 0.025, z);
  mesh.receiveShadow = true;
  return mesh;
}
function addSheetLines(scene) {
  scene.add(lineMesh(SHEET.halfWidth * 2, 0.2, 0, SHEET.hogLineZ, 0xd62828));
  scene.add(lineMesh(SHEET.halfWidth * 2, 0.2, 0, SHEET.backLineZ, 0x1f6fb2));
  scene.add(lineMesh(0.1, 28, 0, 0.5, 0x9fc6da));
}
// Thick flat arrow on the ice, pointing out of the house (-z).
function makeArrow() {
  // Screen-plane arrow beside Bara, pointing up-screen = out.
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffd23c, emissive: 0xcc8800, emissiveIntensity: 0.9, roughness: 0.4,
  });
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.7, 0.12), mat);
  shaft.position.y = 0.85;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.78, 1.25, 4), mat);
  head.rotation.y = Math.PI / 4;
  head.scale.z = 0.18;
  head.position.y = 2.3;
  group.add(shaft, head);
  return group;
}
export function setArrow(arena, boss, visible) {
  arena.arrow.visible = Boolean(visible && boss && !boss.removed);
  if (boss) { arena.arrow.position.set(boss.x + 3.15, 0.05, boss.z + 0.4); arena.arrow.scale.setScalar(0.82); }
}
// The shrinking gap: a bright bar from Bara's back edge to the
// house edge, exactly as long as the cm number says.
function makeDistanceLine() {
  const group = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 1),
    new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0xb22e12, emissiveIntensity: 0.9 }));
  bar.name = "bar";
  const tickGeo = new THREE.BoxGeometry(1.25, 0.12, 0.18);
  const tickA = new THREE.Mesh(tickGeo, bar.material); tickA.name = "tickA";
  const tickB = new THREE.Mesh(tickGeo, bar.material); tickB.name = "tickB";
  group.add(bar, tickA, tickB);
  group.position.y = 0.1;
  return group;
}
export function setDistanceLine(arena, boss, visible) {
  const group = arena.distanceLine;
  group.visible = Boolean(visible && boss && !boss.removed);
  if (!group.visible) return;
  const dir = new THREE.Vector2(boss.x, boss.z - SHEET.houseZ);
  const dist = Math.max(0.001, dir.length());
  dir.divideScalar(dist);
  const edgeX = dir.x * SHEET.houseRadius, edgeZ = SHEET.houseZ + dir.y * SHEET.houseRadius;
  const backX = boss.x + dir.x * boss.radius, backZ = boss.z + dir.y * boss.radius;
  const len = Math.max(0.05, Math.hypot(edgeX - backX, edgeZ - backZ));
  const side = 2.15; // draw the gap beside Bara, not behind him
  const bar = group.getObjectByName("bar");
  bar.scale.z = len;
  bar.position.set((edgeX + backX) / 2 + side, 0, (edgeZ + backZ) / 2);
  bar.rotation.y = Math.atan2(edgeX - backX, edgeZ - backZ);
  group.getObjectByName("tickA").position.set(backX + side, 0, backZ);
  group.getObjectByName("tickB").position.set(edgeX + side, 0, edgeZ);
}
// Jagged cracks radiating through the ice under the giant.
function makeCracks() {
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + rnd() * 0.3;
    let x = 0, z = 0;
    for (let s = 0; s < 4; s++) {
      const nx = x + Math.cos(a + (rnd() - 0.5) * 0.7) * (0.45 + rnd() * 0.4);
      const nz = z + Math.sin(a + (rnd() - 0.5) * 0.7) * (0.45 + rnd() * 0.4);
      pts.push(x, 0, z, nx, 0, nz);
      x = nx; z = nz;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo,
    new THREE.LineBasicMaterial({ color: 0x3d6a82, transparent: true, opacity: 0.85 }));
  lines.position.y = 0.075;
  return lines;
}
export function setCracks(arena, boss, visible) {
  arena.cracks.visible = Boolean(visible && boss);
  if (boss) arena.cracks.position.set(boss.x, 0.075, boss.z);
}
// Ice shards: one instanced burst, recycled per impact.
function makeShards() {
  const N = 90;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xeaf7ff, size: 0.14, transparent: true, opacity: 0.95,
  }));
  points.visible = false;
  return { points, vel: new Float32Array(N * 3), life: 0, n: N };
}
export function spawnImpact(arena, x, z, strength = 1) {
  const s = arena.shards;
  const pos = s.points.geometry.attributes.position.array;
  for (let i = 0; i < s.n; i++) {
    pos[i * 3] = x; pos[i * 3 + 1] = 0.25; pos[i * 3 + 2] = z;
    const a = rnd() * Math.PI * 2, sp = (0.8 + rnd() * 2.6) * strength;
    s.vel[i * 3] = Math.cos(a) * sp;
    s.vel[i * 3 + 1] = 1.2 + rnd() * 2.6 * strength;
    s.vel[i * 3 + 2] = Math.sin(a) * sp;
  }
  s.points.geometry.attributes.position.needsUpdate = true;
  s.life = 0.85;
  s.points.visible = true;
  arena.shake = Math.min(0.34, 0.16 * strength);
}
function stepShards(arena, dt) {
  const s = arena.shards;
  if (!s.points.visible) return;
  s.life -= dt;
  if (s.life <= 0) { s.points.visible = false; return; }
  const pos = s.points.geometry.attributes.position.array;
  for (let i = 0; i < s.n; i++) {
    s.vel[i * 3 + 1] -= 7.5 * dt;
    pos[i * 3] += s.vel[i * 3] * dt;
    pos[i * 3 + 1] = Math.max(0.04, pos[i * 3 + 1] + s.vel[i * 3 + 1] * dt);
    pos[i * 3 + 2] += s.vel[i * 3 + 2] * dt;
  }
  s.points.geometry.attributes.position.needsUpdate = true;
}
export function makeStoneMesh(stone) {
  const group = new THREE.Group();
  const isBoss = Boolean(stone.boss);
  const r = stone.radius * (isBoss ? 2.05 : 1.28);
  let bodyMat;
  if (isBoss) {
    const tex = volcanicTexture();
    bodyMat = new THREE.MeshStandardMaterial({
      map: tex, bumpMap: tex, bumpScale: 0.7, roughness: 0.62,
      emissive: 0x571505, emissiveIntensity: 0.55,
    });
  } else if (stone.team === "us") {
    bodyMat = new THREE.MeshStandardMaterial({ color: 0xffd23c, roughness: 0.32, metalness: 0.08 });
  } else {
    bodyMat = new THREE.MeshStandardMaterial({ map: graniteTexture(210), roughness: 0.5 });
  }
  const profile = [[0.01, 0], [r * 1.08, 0], [r * 1.05, r * 0.34], [r, r * 0.72],
    [r * 0.82, r * (isBoss ? 1.3 : 0.98)], [r * 0.45, r * (isBoss ? 1.58 : 1.12)], [0.01, r * (isBoss ? 1.68 : 1.16)]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(r * 1.3, 28),
    new THREE.MeshBasicMaterial({ color: 0x0a141c, transparent: true, opacity: 0.32, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(r * 0.2, 0.055, r * 0.15);
  group.add(blob);
  if (!isBoss) {
    const handleColor = stone.team === "us" ? 0x1c1c22 : 0xd62828;
    const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.1, 10, 40), M(handleColor, 0.35));
    band.rotation.x = Math.PI / 2;
    band.position.y = r * 0.58;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.14, 10, 24, Math.PI), M(handleColor, 0.35));
    handle.position.y = r * 1.02;
    group.add(band, handle);
  } else {
    group.userData.face = addBossFace(group, r);
  }
  group.position.set(stone.x, 0, stone.z);
  return group;
}
function addBossFace(group, r) {
  const rock = new THREE.MeshStandardMaterial({ map: volcanicTexture(), roughness: 0.7 });
  const dark = M(0x1c1210, 0.6);
  const face = { eyes: [], brows: [], xEyes: [], stars: null, mouth: null, grin: null };
  for (const side of [-1, 1]) {
    const white = new THREE.Mesh(new THREE.SphereGeometry(r * 0.21, 16, 12), M(0xffffff, 0.35));
    white.position.set(side * r * 0.37, r * 1.08, r * 0.82);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(r * 0.1, 12, 9), dark);
    pupil.position.set(side * r * 0.37, r * 1.08, r * 1.07);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(r * 0.46, r * 0.16, r * 0.12), rock);
    lid.position.set(side * r * 0.37, r * 1.24, r * 0.9);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.54, r * 0.15, r * 0.18), dark);
    brow.position.set(side * r * 0.38, r * 1.36, r * 0.82);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.2, r * 0.8, 8), dark);
    horn.position.set(side * r * 0.8, r * 1.42, -r * 0.08);
    horn.rotation.z = side * -0.55;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.21, r * 0.55, 5, 10), rock);
    arm.position.set(side * r * 1.1, r * 1.02, r * 0.16);
    arm.rotation.z = side * -0.7;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 16, 12), rock);
    fist.position.set(side * r * 1.46, r * 1.44, r * 0.4);
    fist.castShadow = true;
    // Dizzy X-eye, hidden until needed.
    const xEye = new THREE.Group();
    for (const rot of [0.7, -0.7]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(r * 0.4, r * 0.09, r * 0.06), dark);
      bar.rotation.z = rot;
      xEye.add(bar);
    }
    xEye.position.set(side * r * 0.37, r * 1.08, r * 1.02);
    xEye.visible = false;
    group.add(white, pupil, lid, brow, horn, arm, fist, xEye);
    face.eyes.push({ white, pupil, lid });
    face.brows.push(brow);
    face.xEyes.push(xEye);
  }
  // Smug grin: a wide shallow arc of teeth.
  const grin = new THREE.Group();
  const mouthBg = new THREE.Mesh(new THREE.BoxGeometry(r * 0.82, r * 0.26, r * 0.1), dark);
  grin.add(mouthBg);
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(r * 0.08, r * 0.2, 6), M(0xf7fafc, 0.4));
    tooth.position.set((i - 2) * r * 0.17, -r * 0.04, r * 0.06);
    tooth.rotation.x = Math.PI;
    grin.add(tooth);
  }
  grin.position.set(0, r * 0.58, r * 0.92);
  grin.rotation.z = 0.07;
  group.add(grin);
  face.grin = grin;
  // Shocked O mouth.
  const oMouth = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.17, r * 0.17, r * 0.08, 20), dark);
  oMouth.rotation.x = Math.PI / 2;
  oMouth.position.set(0, r * 0.56, r * 0.95);
  oMouth.visible = false;
  group.add(oMouth);
  face.mouth = oMouth;
  // Dizzy stars circling the horns.
  const stars = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.13),
      new THREE.MeshStandardMaterial({ color: 0xffd23c, emissive: 0xcc8800, emissiveIntensity: 0.9 }));
    const a = (i / 5) * Math.PI * 2;
    star.position.set(Math.cos(a) * r * 0.95, r * 1.86 + Math.sin(a * 2) * r * 0.08, Math.sin(a) * r * 0.5);
    stars.add(star);
  }
  stars.visible = false;
  group.add(stars);
  face.stars = stars;
  return face;
}
export function setExpression(arena, expression) {
  arena.expression = expression;
  const bossMesh = [...(arena.stoneMeshes?.values() || [])].find((m) => m.userData.face);
  if (!bossMesh) return;
  const f = bossMesh.userData.face;
  const dizzy = expression === "dizzy";
  const shocked = expression === "shocked";
  f.xEyes.forEach((x) => { x.visible = dizzy; });
  f.stars.visible = dizzy;
  f.grin.visible = !shocked;
  f.mouth.visible = shocked;
  f.eyes.forEach(({ white, pupil, lid }, i) => {
    white.visible = pupil.visible = !dizzy;
    const s = shocked ? 1.35 : 1;
    white.scale.setScalar(s);
    pupil.position.y = white.position.y + (shocked ? 0 : 0.02);
    lid.visible = !shocked && !dizzy; // half-lidded smug
    f.brows[i].rotation.z = (i === 0 ? -1 : 1) * (shocked ? 0.35 : dizzy ? -0.15 : -0.28);
    f.brows[i].position.y = white.position.y + (shocked ? 0.34 : 0.28) * (white.geometry.parameters.radius / 0.21);
  });
}
export function makeSweeper(shirtColor) {
  const group = new THREE.Group();
  group.scale.setScalar(1.28);
  const skin = M(0xb97a56, 0.62);
  const shirt = M(shirtColor, 0.72);
  const pants = M(0x22303f, 0.75);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.46, 6, 14), shirt);
  torso.position.y = 0.98; torso.rotation.x = 0.34;
  torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 16), skin);
  head.position.set(0, 1.58, -0.12);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), shirt);
  cap.position.set(0, 1.66, -0.12);
  group.add(torso, head, cap);
  const arms = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 5, 10), pants);
    leg.position.set(side * 0.18, 0.44, side * 0.12);
    leg.rotation.x = side * 0.42;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.42), M(0xf7fafc, 0.5));
    shoe.position.set(side * 0.18, 0.06, side * 0.3 - 0.04);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.46, 5, 10), shirt);
    arm.position.set(side * 0.34, 0.95, -0.42);
    arm.rotation.x = 1.0; arm.rotation.z = side * 0.18;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 9), skin);
    hand.position.set(side * 0.3, 0.74, -0.66);
    group.add(leg, shoe, arm, hand);
    arms.push({ arm, hand, side });
  }
  // The broom: long handle, big bright head — readable at 200 px.
  const brush = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.9, 8), M(0x8a5a33, 0.7));
  stick.rotation.x = 0.78; stick.position.set(0, 0.72, -0.72);
  const brushHead = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.2, 0.34), M(0xffd23c, 0.55));
  brushHead.position.set(0, 0.1, -1.34);
  const bristles = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.14, 0.28), M(0xf7fafc, 0.8));
  bristles.position.set(0, 0.02, -1.34);
  brush.add(stick, brushHead, bristles);
  brush.position.x = 0.62;
  brush.rotation.y = -0.42;
  group.add(brush);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x0a141c, transparent: true, opacity: 0.3, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0.1, 0.03, -0.2);
  group.add(blob);
  return { group, brush, arms };
}
export function setSweeperPose(sweeper, pose) {
  // "jump": broom down, both arms thrown up in celebration.
  const jump = pose === "jump";
  sweeper.brush.visible = !jump;
  for (const { arm, hand, side } of sweeper.arms) {
    arm.rotation.x = jump ? -2.6 : 1.0;
    arm.rotation.z = side * (jump ? 0.55 : 0.18);
    arm.position.set(side * 0.36, jump ? 1.42 : 0.95, jump ? -0.05 : -0.42);
    hand.position.set(side * 0.52, jump ? 1.86 : 0.74, jump ? -0.05 : -0.66);
  }
}
export function syncStones(arena, stones) {
  if (!arena.stoneMeshes) arena.stoneMeshes = new Map();
  const live = new Set(stones);
  for (const [stone, mesh] of arena.stoneMeshes) {
    if (!live.has(stone)) {
      arena.stoneGroup.remove(mesh);
      arena.stoneMeshes.delete(stone);
    }
  }
  for (const stone of stones) {
    let mesh = arena.stoneMeshes.get(stone);
    if (!mesh) {
      mesh = makeStoneMesh(stone);
      arena.stoneMeshes.set(stone, mesh);
      arena.stoneGroup.add(mesh);
      if (stone.boss) setExpression(arena, arena.expression);
    }
    mesh.visible = !stone.removed;
    const bossOut = stone.boss &&
      Math.hypot(stone.x, stone.z - SHEET.houseZ) + stone.radius > SHEET.houseRadius;
    mesh.position.set(stone.x, bossOut ? 0.85 : 0, stone.z);
    mesh.rotation.z = bossOut ? 0.55 : 0;
    mesh.rotation.x = bossOut ? -1.25 : 0;
    mesh.rotation.y = bossOut ? 0.45 : 0;
    if (!stone.boss && stone.moving) mesh.rotation.y -= stone.spin * 0.03;
  }
  drawTrails(arena, stones);
}
function drawTrails(arena, stones) {
  arena.trailGroup.clear();
  for (const stone of stones) {
    if (!stone.trail || stone.trail.length < 2) continue;
    const points = stone.trail.map(([x, z]) => new THREE.Vector3(x, 0.06, z));
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, stone.boss ? 0.1 : 0.07, 8),
      new THREE.MeshStandardMaterial({
        color: stone.team === "us" ? 0xffd23c : 0xff5a3c,
        transparent: true, opacity: 0.75, roughness: 0.4,
      }),
    );
    arena.trailGroup.add(tube);
  }
}
// Three thick lanes on the ice, one per shot, from the real
// forecast trajectories.
export function setLanes(arena, lanes) {
  arena.laneGroup.clear();
  if (!lanes) return;
  lanes.forEach((lane, laneIndex) => {
    if (!lane.path || lane.path.length < 2) return;
    // Fan the three lanes apart at the launch end so each colour
    // reads on the ice; they merge into the real forecast line.
    const fan = [-2.0, 0, 2.0][laneIndex] || 0;
    const points = [
      new THREE.Vector3(fan * 1.55, 0.12, -2.6),
      new THREE.Vector3(fan * 0.85, 0.12, -5.6),
      ...lane.path.filter(([, z]) => z < -5.6).map(([x, z]) => new THREE.Vector3(x, 0.12, z)),
    ];
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 48, lane.selected ? 0.26 : 0.22, 10),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(lane.color),
        emissive: new THREE.Color(lane.color), emissiveIntensity: 0.45,
        transparent: true, opacity: lane.selected ? 1 : 0.88, roughness: 0.4,
      }),
    );
    tube.scale.y = 0.55;
    arena.laneGroup.add(tube);
    const [ex, ez] = lane.path[lane.path.length - 1];
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.09, 8, 28),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(lane.color), roughness: 0.4 }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(
      Math.max(-SHEET.halfWidth, Math.min(SHEET.halfWidth, ex)), 0.08,
      Math.max(SHEET.backLineZ, Math.min(0, ez)));
    arena.laneGroup.add(ring);
  });
}
export function setAimPreview(arena, angle, power, visible) {
  if (!arena.aimGroup) {
    arena.aimGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 7.5),
      new THREE.MeshStandardMaterial({ color: 0xffd23c, emissive: 0xcc8800, emissiveIntensity: 0.7, transparent: true, opacity: 0.92 }));
    shaft.position.z = -3.75;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xff5a3c, emissive: 0x9d2b12, emissiveIntensity: 0.6 }));
    head.rotation.x = -Math.PI / 2;
    head.position.z = -8.1;
    arena.aimGroup.add(shaft, head);
    arena.scene.add(arena.aimGroup);
  }
  arena.aimGroup.visible = visible;
  arena.aimGroup.position.set(0, 0.08, 0.6);
  arena.aimGroup.rotation.y = -angle;
  arena.aimGroup.scale.set(1, 1, 0.5 + power * 0.8);
}
// Screen position of a point above Bara's head, for the DOM tag.
export function projectPoint(arena, x, y, z) {
  const v = new THREE.Vector3(x, y, z).project(arena.camera);
  return { x: (v.x * 0.5 + 0.5) * 100, y: (-v.y * 0.5 + 0.5) * 100, behind: v.z > 1 };
}
export function renderArena(arena) {
  const now = performance.now();
  const dt = Math.min(0.05, (now - arena.lastT) / 1000);
  arena.lastT = now;
  stepShards(arena, dt);
  if (arena.shake > 0.003) {
    arena.camera.position.set(
      arena.camBase.x + (rnd() - 0.5) * arena.shake,
      arena.camBase.y + (rnd() - 0.5) * arena.shake,
      arena.camBase.z);
    arena.shake *= Math.pow(0.0018, dt); // fast decay, ~0.35 s
  } else {
    arena.camera.position.copy(arena.camBase);
  }
  arena.camera.lookAt(arena.camLook);
  if (arena.arrow.visible) {
    const pulse = 1 + Math.sin(now / 260) * 0.07;
    arena.arrow.scale.set(pulse, 1, pulse);
  }
  const bossMesh = [...(arena.stoneMeshes?.values() || [])].find((m) => m.userData.face);
  if (bossMesh?.userData.face.stars.visible) {
    bossMesh.userData.face.stars.rotation.y = now / 420;
  }
  const w = arena.renderer.domElement.clientWidth || 1280;
  const h = arena.renderer.domElement.clientHeight || 720;
  arena.renderer.setSize(w, h, false);
  arena.camera.aspect = w / h;
  arena.camera.updateProjectionMatrix();
  arena.renderer.render(arena.scene, arena.camera);
  return arena.renderer.info.render.calls;
}

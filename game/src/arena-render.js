// Toy-3D arena: textured ice, house rings, crowd stands, ad boards,
// sweepers with brushes, and stones whose boss wears a granite face.
import * as THREE from "three";
import { SHEET } from "./curling-physics.js";

function canvasTexture(draw, w = 512, h = 512) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function iceTexture() {
  return canvasTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#dff4fb"); grad.addColorStop(0.55, "#bfe6f4"); grad.addColorStop(1, "#9fd2ea");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${0.05 + (i % 7) * 0.02})`;
      g.fillRect((i * 173) % w, (i * 311) % h, 2.4, 1.2);
    }
    g.strokeStyle = "rgba(90,150,190,0.20)";
    for (let i = 0; i < 46; i++) {
      g.beginPath();
      const y = (i * 97) % h;
      g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 14, w * 0.7, y - 14, w, y + 6); g.stroke();
    }
  }, 512, 1024);
}
export function graniteTexture(hue) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = `hsl(${hue},14%,58%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = `hsla(${hue},18%,${34 + (i % 9) * 6}%,0.55)`;
      g.fillRect((i * 131) % w, (i * 197) % h, 3, 3);
    }
    g.strokeStyle = "rgba(40,36,34,0.65)"; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      g.beginPath();
      let x = (i * 67) % w, y = (i * 41) % h;
      g.moveTo(x, y);
      for (let s = 0; s < 5; s++) { x += 26 - (s * 13) % 40; y += 34; g.lineTo(x, y); }
      g.stroke();
    }
  }, 256, 256);
}
function boardTexture(text, bg, fg) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg; g.font = "900 54px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2);
  }, 512, 96);
}
export function createArena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8fd0ee);
  scene.fog = new THREE.Fog(0xaadcf2, 34, 70);
  const camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 120);
  camera.position.set(0, 9.2, 3.6);
  camera.lookAt(0, 0, -6.2);
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.9);
  sun.position.set(-9, 16, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -16;
  scene.add(sun, new THREE.HemisphereLight(0xcfeaff, 0x8a6a4a, 0.95));

  const ice = new THREE.Mesh(
    new THREE.PlaneGeometry(SHEET.halfWidth * 2 + 1.6, 30),
    new THREE.MeshStandardMaterial({ map: iceTexture(), roughness: 0.32, metalness: 0.04 }),
  );
  ice.rotation.x = -Math.PI / 2;
  ice.position.z = 1;
  ice.receiveShadow = true;
  scene.add(ice);
  addHouseRings(scene);
  addSheetLines(scene);
  addStandsAndBoards(scene);
  addFlagsAndLamps(scene);
  const stoneGroup = new THREE.Group();
  scene.add(stoneGroup);
  const trailGroup = new THREE.Group();
  scene.add(trailGroup);
  const sweepers = [makeSweeper(0x0e9aa7), makeSweeper(0xf2b134)];
  sweepers.forEach((s) => scene.add(s.group));
  return { renderer, scene, camera, stoneGroup, trailGroup, sweepers };
}
function ringMesh(radius, color, z) {
  const mesh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 64),
    new THREE.MeshStandardMaterial({ color, roughness: 0.42 }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.012 + (2.3 - radius) * 0.004, z);
  mesh.receiveShadow = true;
  return mesh;
}
function addHouseRings(scene) {
  scene.add(ringMesh(SHEET.houseRadius, 0x2b6cb0, SHEET.houseZ));
  scene.add(ringMesh(1.62, 0xf7fafc, SHEET.houseZ));
  scene.add(ringMesh(1.02, 0xd64545, SHEET.houseZ));
  scene.add(ringMesh(0.46, 0xf7fafc, SHEET.houseZ));
  scene.add(ringMesh(SHEET.buttonRadius, 0x2b6cb0, SHEET.houseZ));
}
function lineMesh(width, depth, x, z, color) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color }),
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.02, z);
  return mesh;
}
function addSheetLines(scene) {
  scene.add(lineMesh(SHEET.halfWidth * 2, 0.14, 0, SHEET.hogLineZ, 0xd64545));
  scene.add(lineMesh(SHEET.halfWidth * 2, 0.14, 0, SHEET.backLineZ, 0x2b6cb0));
  scene.add(lineMesh(0.09, 27, 0, 1, 0x7fb6d9));
  scene.add(lineMesh(0.16, 1.1, 0, SHEET.hackZ, 0x334155));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.5, 29),
      new THREE.MeshStandardMaterial({ color: 0x175e7a, roughness: 0.55 }),
    );
    rail.position.set(side * (SHEET.halfWidth + 0.55), 0.25, 1);
    rail.castShadow = rail.receiveShadow = true;
    scene.add(rail);
  }
}
function addStandsAndBoards(scene) {
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      const tier = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.5, 29),
        new THREE.MeshStandardMaterial({ color: row % 2 ? 0x2c5f7c : 0x24506b, roughness: 0.8 }),
      );
      tier.position.set(side * (8.2 + row * 0.8), 0.25 + row * 0.55, 0);
      tier.receiveShadow = true;
      scene.add(tier);
    }
  }
  const crowdGeo = new THREE.BoxGeometry(0.3, 0.44, 0.28);
  const crowd = new THREE.InstancedMesh(crowdGeo, new THREE.MeshStandardMaterial({ roughness: 0.8 }), 420);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let n = 0;
  for (const side of [-1, 1]) {
    for (let row = 0; row < 5; row++) {
      for (let i = 0; i < 42; i++) {
        dummy.position.set(side * (8.2 + row * 0.8), 0.55 + row * 0.55, -13 + i * 0.66);
        dummy.rotation.y = side > 0 ? -0.5 : 0.5;
        dummy.updateMatrix();
        crowd.setMatrixAt(n, dummy.matrix);
        crowd.setColorAt(n, color.setHSL((n * 0.137) % 1, 0.62, 0.55));
        n++;
      }
    }
  }
  crowd.count = n;
  scene.add(crowd);
  const ads = [["PUSH THE GIANT!", "#123a5c", "#ffd166"], ["144 BOSS STONES", "#7a1f2b", "#ffffff"], ["SWEEP HARD", "#0e6b6e", "#ffffff"], ["BARA 8x MASS", "#f2b134", "#263238"]];
  ads.forEach(([text, bg, fg], i) => {
    for (const side of [-1, 1]) {
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 1.0, 5.6),
        new THREE.MeshStandardMaterial({ map: boardTexture(text, bg, fg), roughness: 0.6 }),
      );
      board.position.set(side * 6.45, 0.55, -10.5 + i * 6.4);
      board.castShadow = true;
      scene.add(board);
    }
  });
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(19, 0.3, 4.2),
    new THREE.MeshStandardMaterial({ color: 0x2c5f7c, roughness: 0.7 }),
  );
  roof.position.set(0, 4.6, -15.6);
  scene.add(roof);
}
function addFlagsAndLamps(scene) {
  const flagGeo = new THREE.ConeGeometry(0.24, 0.62, 4);
  const flags = new THREE.InstancedMesh(flagGeo, new THREE.MeshStandardMaterial({ roughness: 0.75 }), 72);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < 72; i++) {
    const t = i / 71;
    dummy.position.set(-8 + t * 16, 5.4 - Math.sin(t * Math.PI) * 0.8, -14.2);
    dummy.rotation.z = Math.PI;
    dummy.updateMatrix();
    flags.setMatrixAt(i, dummy.matrix);
    flags.setColorAt(i, color.setHSL((i * 0.11) % 1, 0.8, 0.55));
  }
  scene.add(flags);
  for (const [x, z] of [[-6.8, 10], [6.8, 10], [-6.8, -12], [6.8, -12]]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 4.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155 }),
    );
    pole.position.set(x, 2.3, z);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 1.6 }),
    );
    bulb.position.set(x, 4.75, z);
    scene.add(pole, bulb);
  }
}
export function makeStoneMesh(stone) {
  const group = new THREE.Group();
  const isBoss = Boolean(stone.boss);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: graniteTexture(isBoss ? stone.boss.hue : stone.team === "us" ? 190 : 8),
    roughness: 0.48, metalness: 0.05,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(stone.radius, stone.radius * 1.06, stone.radius * 0.72, 36), bodyMat);
  body.position.y = stone.radius * 0.36;
  body.castShadow = body.receiveShadow = true;
  group.add(body);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(stone.radius * 0.99, stone.radius * 0.09, 10, 40),
    new THREE.MeshStandardMaterial({ color: stone.team === "us" ? 0x0e9aa7 : 0xd64545, roughness: 0.35 }),
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = stone.radius * 0.55;
  group.add(band);
  const handle = new THREE.Mesh(
    new THREE.TorusGeometry(stone.radius * 0.42, stone.radius * 0.11, 10, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: stone.team === "us" ? 0x0e9aa7 : 0xd64545, roughness: 0.3 }),
  );
  handle.position.y = stone.radius * 0.72;
  handle.castShadow = true;
  group.add(handle);
  if (isBoss) addBossFace(group, stone.radius);
  group.position.set(stone.x, 0, stone.z);
  return group;
}
function addBossFace(group, r) {
  const dark = new THREE.MeshStandardMaterial({ color: 0x2d2a26, roughness: 0.6 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.13, 14, 10), new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xcc8800, emissiveIntensity: 0.7 }));
    eye.position.set(side * r * 0.34, r * 0.78, r * 0.82);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.11, r * 0.12), dark);
    brow.position.set(side * r * 0.34, r * 0.98, r * 0.84);
    brow.rotation.z = side * -0.42;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.55, 8), dark);
    horn.position.set(side * r * 0.72, r * 0.95, 0);
    horn.rotation.z = side * -0.5;
    group.add(eye, brow, horn);
  }
  for (let i = 0; i < 5; i++) {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(r * 0.07, r * 0.2, 6), new THREE.MeshStandardMaterial({ color: 0xf7fafc }));
    tooth.position.set((i - 2) * r * 0.17, r * 0.42, r * 0.94);
    tooth.rotation.x = Math.PI;
    group.add(tooth);
  }
  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.01, r * 0.08, 8, 40),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 }),
  );
  belt.rotation.x = Math.PI / 2;
  belt.position.y = r * 0.2;
  group.add(belt);
}
export function makeSweeper(shirtColor) {
  const group = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xb97a56, roughness: 0.65 });
  const shirt = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x24425c, roughness: 0.75 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.42, 6, 12), shirt);
  torso.position.y = 0.95; torso.rotation.x = 0.35; torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 20, 14), skin);
  head.position.set(0, 1.52, -0.12); head.castShadow = true;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), shirt);
  cap.position.copy(head.position).y += 0.05;
  group.add(torso, head, cap);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 5, 10), pants);
    leg.position.set(side * 0.16, 0.42, side * 0.1);
    leg.rotation.x = side * 0.35;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.34), new THREE.MeshStandardMaterial({ color: 0xf7fafc }));
    shoe.position.set(side * 0.16, 0.05, side * 0.22 - 0.05);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.44, 5, 10), skin);
    arm.position.set(side * 0.3, 1.02, -0.3);
    arm.rotation.x = 0.95; arm.rotation.z = side * 0.25;
    group.add(leg, shoe, arm);
  }
  const brush = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a33 }));
  stick.rotation.x = 0.8; stick.position.set(0, 0.62, -0.62);
  const brushHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.2), new THREE.MeshStandardMaterial({ color: 0xf2b134 }));
  brushHead.position.set(0, 0.08, -1.05);
  brush.add(stick, brushHead);
  group.add(brush);
  return { group, brush };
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
    }
    mesh.visible = !stone.removed;
    mesh.position.set(stone.x, 0, stone.z);
    mesh.rotation.y -= stone.spin * 0.02 * (stone.moving ? 1 : 0);
  }
  drawBrushTrails(arena, stones);
}
function drawBrushTrails(arena, stones) {
  arena.trailGroup.clear();
  for (const stone of stones) {
    if (stone.trail.length < 2) continue;
    const points = stone.trail.map(([x, z]) => new THREE.Vector3(x, 0.035, z));
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: stone.team === "us" ? 0x0e9aa7 : 0xd64545, transparent: true, opacity: 0.75 }),
    );
    arena.trailGroup.add(line);
  }
}
export function setAimPreview(arena, angle, power, visible) {
  if (!arena.aimGroup) {
    arena.aimGroup = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.06, 7),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85 }),
    );
    shaft.position.z = -3.5;
    const head = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.1, 4),
      new THREE.MeshBasicMaterial({ color: 0xef476f }),
    );
    head.rotation.x = -Math.PI / 2;
    head.position.z = -7.4;
    const stone = makeStoneMesh({ team: "us", radius: SHEET.stoneRadius, boss: null });
    arena.aimGroup.add(shaft, head, stone);
    arena.scene.add(arena.aimGroup);
  }
  arena.aimGroup.visible = visible;
  arena.aimGroup.position.set(0, 0.06, 1.2);
  arena.aimGroup.rotation.y = -angle;
  arena.aimGroup.scale.set(1, 1, 0.55 + power * 0.75);
}
export function renderArena(arena) {
  const w = arena.renderer.domElement.clientWidth || 1280;
  const h = arena.renderer.domElement.clientHeight || 720;
  arena.renderer.setSize(w, h, false);
  arena.camera.aspect = w / h;
  arena.camera.updateProjectionMatrix();
  arena.renderer.render(arena.scene, arena.camera);
  return arena.renderer.info.render.calls;
}

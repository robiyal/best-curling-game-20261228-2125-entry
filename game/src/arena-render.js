// Toy-3D arena, staging paritas gate v3: kamera dekat ke house,
// fasad bertekstur + tribun kerumunan masuk frame, sweeper
// beranatomi, boss stone bervolume bermassa. Pola toolkit v3
// (material bertekstur, cahaya sore, bayangan kontak, UI sistem
// di HUD) ditulis fresh untuk entry ini.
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

const texCache = new Map();
function cached(key, make) {
  if (!texCache.has(key)) texCache.set(key, make());
  return texCache.get(key);
}
export function iceTexture() {
  return cached("ice", () => canvasTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#4fc3f2"); grad.addColorStop(0.5, "#1593d8"); grad.addColorStop(1, "#066fae");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    // pebble curling: ribuan titik es
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(255,255,255,${0.05 + rnd() * 0.13})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 2.2, 0, 7); g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(70,130,175,${0.04 + rnd() * 0.08})`;
      g.fillRect(rnd() * w, rnd() * h, 2.6, 1.4);
    }
    // goresan sapuan + jejak batu melengkung
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(80,145,190,${0.14 + rnd() * 0.22})`;
      g.lineWidth = 1 + rnd() * 2.4;
      g.beginPath();
      const x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      g.bezierCurveTo(x + 60 - rnd() * 120, y + 90, x + 90 - rnd() * 180, y + 190, x + 40 - rnd() * 80, y + 300);
      g.stroke();
    }
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 3 + rnd() * 4;
      g.beginPath();
      const x = w * 0.2 + rnd() * w * 0.6;
      g.moveTo(x, h); g.quadraticCurveTo(x + 70 - rnd() * 140, h * 0.55, x + 30 - rnd() * 60, h * 0.16);
      g.stroke();
    }
  }, 1024, 1024));
}
export function graniteTexture(hue) {
  return cached("granite" + hue, () => canvasTexture((g, w, h) => {
    g.fillStyle = `hsl(${hue},34%,50%)`; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = `hsla(${hue},42%,${24 + rnd() * 54}%,0.65)`;
      g.fillRect(rnd() * w, rnd() * h, 3.4, 3.4);
    }
    g.strokeStyle = "rgba(32,28,26,0.8)"; g.lineWidth = 3;
    for (let i = 0; i < 13; i++) {
      g.beginPath();
      let x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += 44 - rnd() * 88; y += 30 + rnd() * 30; g.lineTo(x, y); }
      g.stroke();
    }
  }, 512, 512));
}
function facadeTexture(base, sign, accent) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = `rgba(60,40,20,${rnd() * 0.12})`;
      g.fillRect(rnd() * w, rnd() * h, 4, 4);
    }
    // jendela berbingkai, sebagian menyala
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = 26 + col * 62, y = 212 + row * 66;
      g.fillStyle = "#f7ead0"; g.fillRect(x - 5, y - 5, 46, 64);
      g.fillStyle = rnd() > 0.42 ? "#ffd98a" : "#31556e";
      g.fillRect(x, y, 36, 54);
      g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(x, y, 36, 10);
      g.fillStyle = accent; g.fillRect(x - 7, y + 58, 50, 9);
    }
    // Sign band sits below the roofline, fully inside the frame:
    // at the texture top it was clipped by the viewport edge.
    g.fillStyle = accent; g.fillRect(0, 130, w, 66);
    g.fillStyle = "#fff7e0"; g.font = "900 32px Arial";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(sign, w / 2, 166);
    g.fillStyle = "rgba(40,26,16,0.85)"; g.fillRect(0, h - 26, w, 26);
  }, 288, 512);
}
function boardTexture(text, bg, fg) {
  return canvasTexture((g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = fg; g.font = "900 62px Arial"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, w / 2, h / 2 + 2);
  }, 640, 128);
}
function woodTexture() {
  return cached("woodTexture", () => canvasTexture((g, w, h) => {
    g.fillStyle = "#9a6535"; g.fillRect(0, 0, w, h);
    for (let plank = 0; plank < 8; plank++) {
      g.fillStyle = `hsl(28,52%,${30 + rnd() * 14}%)`;
      g.fillRect(0, plank * h / 8, w, h / 8 - 3);
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = `rgba(70,40,16,${0.16 + rnd() * 0.3})`;
        g.lineWidth = 1 + rnd() * 2;
        const y = plank * h / 8 + rnd() * h / 8;
        g.beginPath(); g.moveTo(0, y);
        g.bezierCurveTo(w * 0.3, y + 4 - rnd() * 8, w * 0.7, y + 4 - rnd() * 8, w, y);
        g.stroke();
      }
      g.fillStyle = "rgba(40,22,8,0.9)"; g.fillRect(0, (plank + 1) * h / 8 - 3, w, 3);
    }
  }, 512, 512));
}
function clothTexture() {
  return cached("clothTexture", () => canvasTexture((g, w, h) => {
    for (let i = 0; i < 10; i++) {
      g.fillStyle = i % 2 ? "#f7ead0" : "#ffffff";
      g.fillRect(i * w / 10, 0, w / 10, h);
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(90,70,50,${rnd() * 0.14})`;
      g.fillRect(rnd() * w, rnd() * h, 3, 1.4);
    }
  }, 256, 256));
}
function roofTexture() {
  return cached("roofTexture", () => canvasTexture((g, w, h) => {
    g.fillStyle = "#8a3b2e"; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 9; row++) for (let col = 0; col < 12; col++) {
      g.fillStyle = `hsl(${12 + rnd() * 14},62%,${30 + rnd() * 18}%)`;
      g.beginPath();
      g.arc(col * w / 12 + w / 24, row * h / 9 + h / 9, w / 24, Math.PI, 0);
      g.fill();
      g.strokeStyle = "rgba(50,18,10,0.55)"; g.stroke();
    }
  }, 512, 512));
}
function skyTexture() {
  return canvasTexture((g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1d7fd6"); grad.addColorStop(0.45, "#4db2ec");
    grad.addColorStop(0.78, "#a8dcf7"); grad.addColorStop(1, "#ffe3ae");
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    const glow = g.createRadialGradient(w * 0.52, h * 0.34, 10, w * 0.52, h * 0.34, w * 0.3);
    glow.addColorStop(0, "rgba(255,214,120,0.95)");
    glow.addColorStop(0.25, "rgba(255,190,90,0.45)");
    glow.addColorStop(1, "rgba(255,190,90,0)");
    g.fillStyle = glow; g.fillRect(0, 0, w, h);
  }, 1024, 512);
}
const M = (color, roughness = 0.75) => new THREE.MeshStandardMaterial({ color, roughness });

export function createArena(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(1.25, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x35a8e8);
  scene.fog = new THREE.Fog(0xbfe3f5, 24, 72); // aerial perspective antar bidang
  // Kamera dekat: house + BARA subjek besar, tribun tepi frame.
  const camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 120);
  camera.position.set(-0.5, 5.75, 1.85);
  camera.lookAt(0.15, 0.4, -7.65);
  const sun = new THREE.DirectionalLight(0xffc978, 4.1); // late-afternoon sun, named light
  sun.position.set(-10, 15, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
  sun.shadow.camera.top = 18; sun.shadow.camera.bottom = -15;
  scene.add(sun, new THREE.HemisphereLight(0xbfe9ff, 0x8a5a2b, 1.15));

  const apron = new THREE.Mesh(new THREE.PlaneGeometry(46, 40),
    new THREE.MeshStandardMaterial({ map: woodTexture(), color: 0xd8b083, roughness: 0.85 }));
  apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.06, -3);
  apron.receiveShadow = true;
  scene.add(apron);
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(SHEET.halfWidth * 2 + 1.7, 0.22, 31),
    new THREE.MeshStandardMaterial({ map: iceTexture(), bumpMap: iceTexture(), bumpScale: 0.5, roughness: 0.16, metalness: 0.12 }),
  );
  ice.position.set(0, -0.11, 0.5);
  ice.receiveShadow = true;
  scene.add(ice);
  addHouseRings(scene);
  addSheetLines(scene);
  addFacades(scene);
  addStandsAndBoards(scene);
  addFlagsAndLamps(scene);
  addBackdrop(scene);
  const stoneGroup = new THREE.Group();
  scene.add(stoneGroup);
  const trailGroup = new THREE.Group();
  scene.add(trailGroup);
  const sweepers = [makeSweeper(0x0e9aa7), makeSweeper(0xf2b134)];
  sweepers.forEach((s) => scene.add(s.group));
  return { renderer, scene, camera, stoneGroup, trailGroup, sweepers };
}
function ringMesh(radius, color, z, y) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.05, 56), M(color, 0.42));
  mesh.position.set(0, y, z);
  mesh.receiveShadow = true;
  return mesh;
}
function addHouseRings(scene) {
  const tex = canvasTexture((g, w, h) => {
    const rings = [[1, "#f7fafc"], [0.87, "#1f6fb2"], [0.63, "#f7fafc"],
      [0.4, "#d62828"], [0.19, "#f7fafc"], [0.12, "#d62828"]];
    for (const [f, c] of rings) {
      g.fillStyle = c;
      g.beginPath(); g.arc(w / 2, h / 2, (w / 2) * f, 0, 7); g.fill();
    }
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.25})`;
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.6, 0, 7); g.fill();
    }
  }, 512, 512);
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(SHEET.houseRadius + 0.34, SHEET.houseRadius + 0.34, 0.07, 56),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 }));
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
  scene.add(lineMesh(0.13, 28, 0, 0.5, 0x5b9bc4));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 30),
      new THREE.MeshStandardMaterial({ map: graniteTexture(200), color: 0x2b7ea6, roughness: 0.6 }));
    rail.position.set(side * (SHEET.halfWidth + 0.72), 0.31, 0.5);
    rail.receiveShadow = true;
    scene.add(rail);
  }
}
function addFacades(scene) {
  const signs = [["CURLING", "#f59e0b", "#0e7c86"], ["BARA", "#e4572e", "#7a1f2b"],
    ["HOUSE", "#2ec4b6", "#175e7a"], ["HAMMER", "#ffd166", "#b45309"],
    ["SHEET", "#9b5de5", "#5b3a8a"], ["CLUB", "#4361ee", "#123a5c"],
    ["144", "#ef476f", "#c2410c"]];
  const awnings = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  signs.forEach(([sign, base, accent], i) => {
    const hgt = 4.7 + (i % 3) * 0.45;
    const tex = facadeTexture(base, sign, accent);
    const side = M(new THREE.Color(base).multiplyScalar(0.82), 0.85);
    const front = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.4, roughness: 0.85 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(2.45, hgt, 2.4), side);
    b.position.set(-6.1 + i * 2.45, hgt / 2 - 0.2, -15.8);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.45, hgt), front);
    face.position.set(b.position.x, b.position.y, -14.58);
    scene.add(b, face);
    awnings.push([b.position.x, accent]);
  });
  const cloth = clothTexture();
  const awn = new THREE.InstancedMesh(new THREE.BoxGeometry(2.65, 0.16, 1.1),
    new THREE.MeshStandardMaterial({ map: cloth, roughness: 0.9 }), awnings.length);
  awnings.forEach(([x, accent], i) => {
    dummy.position.set(x, 1.55, -14.35);
    dummy.rotation.set(0.32, 0, 0);
    dummy.updateMatrix();
    awn.setMatrixAt(i, dummy.matrix);
    awn.setColorAt(i, color.set(accent));
  });
  scene.add(awn);
  // Atap genteng miring + cerobong: bidang material di atas fasad,
  // puncak latar terlihat di celah antara atap.
  const roofTex = roofTexture();
  const roofs = new THREE.InstancedMesh(new THREE.ConeGeometry(3.15, 1.9, 4),
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.85, flatShading: true }), signs.length);
  const chimneys = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 1.5, 0.55),
    new THREE.MeshStandardMaterial({ map: graniteTexture(14), roughness: 0.9 }), signs.length);
  signs.forEach(([, , accent], i) => {
    const hgt = 4.7 + (i % 3) * 0.45;
    dummy.position.set(-6.1 + i * 2.45, hgt + 0.68, -15.8);
    dummy.rotation.set(0, Math.PI / 4, 0);
    dummy.scale.set(0.64, 1, 0.62);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
    roofs.setColorAt(i, color.set(accent).lerp(new THREE.Color(0xffffff), 0.45));
    dummy.position.set(-6.1 + i * 2.45 + 0.8, hgt + 1.15, -16.1);
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix();
    chimneys.setMatrixAt(i, dummy.matrix);
  });
  scene.add(roofs, chimneys);
}
function addStandsAndBoards(scene) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  // tribun bertingkat dua sisi, instanced
  const tiers = new THREE.InstancedMesh(new THREE.BoxGeometry(1.05, 0.55, 27), M(0xffffff, 0.85), 10);
  let n = 0;
  for (const side of [-1, 1]) for (let row = 0; row < 5; row++) {
    dummy.position.set(side * (6.9 + row * 0.78), 0.28 + row * 0.58, -2.5);
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix();
    tiers.setMatrixAt(n, dummy.matrix);
    tiers.setColorAt(n, color.set(row % 2 ? 0xff8c42 : 0x118ab2));
    n++;
  }
  tiers.receiveShadow = true;
  scene.add(tiers);
  // kerumunan: badan kapsul + kepala, instanced berwarna
  const perSide = 5 * 34;
  const bodies = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.21, 0.34, 4, 10), M(0xffffff, 0.8), perSide * 2);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.19, 12, 9), M(0xffffff, 0.65), perSide * 2);
  n = 0;
  for (const side of [-1, 1]) for (let row = 0; row < 5; row++) for (let i = 0; i < 34; i++) {
    const x = side * (6.9 + row * 0.78) + (rnd() - 0.5) * 0.3;
    const y = 0.85 + row * 0.58 + rnd() * 0.14;
    const z = -14.6 + i * 0.74 + (rnd() - 0.5) * 0.3;
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, side > 0 ? -0.55 : 0.55, (rnd() - 0.5) * 0.24);
    dummy.scale.setScalar(0.92 + rnd() * 0.3);
    dummy.updateMatrix();
    bodies.setMatrixAt(n, dummy.matrix);
    bodies.setColorAt(n, color.setHSL(rnd(), 0.92, 0.56));
    dummy.position.y = y + 0.52 * dummy.scale.y;
    dummy.updateMatrix();
    heads.setMatrixAt(n, dummy.matrix);
    heads.setColorAt(n, color.setHSL(0.07 + rnd() * 0.05, 0.5, 0.42 + rnd() * 0.3));
    n++;
  }
  scene.add(bodies, heads);
  // Topi kerumunan bervariasi: kerucut kain berwarna di atas kepala.
  const hats = new THREE.InstancedMesh(new THREE.ConeGeometry(0.27, 0.3, 9),
    new THREE.MeshStandardMaterial({ map: clothTexture(), roughness: 0.9 }), perSide * 2);
  n = 0;
  seed = 987654;
  for (const side of [-1, 1]) for (let row = 0; row < 5; row++) for (let i = 0; i < 34; i++) {
    const x = side * (6.9 + row * 0.78) + (rnd() - 0.5) * 0.3;
    const y = 0.85 + row * 0.58 + rnd() * 0.14;
    const z = -14.6 + i * 0.74 + (rnd() - 0.5) * 0.3;
    dummy.position.set(x, y + 0.74, z);
    dummy.rotation.set((rnd() - 0.5) * 0.35, 0, (rnd() - 0.5) * 0.35);
    dummy.scale.setScalar(0.9 + rnd() * 0.35);
    dummy.updateMatrix();
    hats.setMatrixAt(n, dummy.matrix);
    hats.setColorAt(n, color.setHSL(rnd(), 0.9, 0.52));
    n++;
  }
  scene.add(hats);
  // papan iklan miring menghadap kamera di tepi sheet
  const ads = [["PUSH THE GIANT!", "#123a5c", "#ffd166"], ["144 BOSS STONES", "#7a1f2b", "#ffffff"],
    ["SWEEP HARD", "#0e6b6e", "#ffffff"], ["BARA 8x MASS", "#f2b134", "#263238"]];
  ads.forEach(([text, bg, fg], i) => {
    for (const side of [i % 2 ? 1 : -1]) {
      const tex = boardTexture(text, bg, fg);
      const face = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, side: THREE.DoubleSide });
      const board = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 1.15), face);
      board.position.set(side * 6.05, 0.72, -11.5 + i * 6.2);
      board.rotation.y = Math.PI / 2 + side * -0.16;
      
      scene.add(board);
    }
  });
}
function addFlagsAndLamps(scene) {
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const flags = new THREE.InstancedMesh(new THREE.ConeGeometry(0.3, 0.78, 4), M(0xffffff, 0.8), 96);
  for (let i = 0; i < 96; i++) {
    const t = (i % 48) / 47;
    const z = i < 48 ? -13.6 : -6.5;
    dummy.position.set(-11 + t * 22, 6.3 - Math.sin(t * Math.PI) * 0.9 + (i < 48 ? 0.7 : 0), z);
    dummy.rotation.set(Math.PI, 0, (rnd() - 0.5) * 0.3);
    dummy.scale.set(1, 1, 0.22);
    dummy.updateMatrix();
    flags.setMatrixAt(i, dummy.matrix);
    flags.setColorAt(i, color.set([0xd62828, 0xffd166, 0x0e9aa7, 0xe4572e][i % 4]));
  }
  scene.add(flags);
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 5, 8), M(0x334155, 0.6), 4);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.36, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd166, emissiveIntensity: 1.7 }), 4);
  [[-6.4, 7], [6.4, 7], [-6.4, -12.5], [6.4, -12.5]].forEach(([x, z], i) => {
    dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1);
    dummy.position.set(x, 2.5, z); dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 5.15; dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  scene.add(poles, bulbs);
  // Rangkaian lentera menyala melengkung di atas tribun dua sisi.
  const lanterns = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 12, 9),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffaa33, emissiveIntensity: 0.9, roughness: 0.5 }), 72);
  for (let i = 0; i < 72; i++) {
    const side = i < 36 ? -1 : 1;
    const t = (i % 36) / 35;
    dummy.position.set(side * 8.6, 5.6 - Math.sin(t * Math.PI * 4) * 0.45, -14 + t * 22);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1.25, 1);
    dummy.updateMatrix();
    lanterns.setMatrixAt(i, dummy.matrix);
    lanterns.setColorAt(i, color.set([0xffd166, 0xef476f, 0x2ec4b6, 0xff8c42][i % 4]));
  }
  scene.add(lanterns);
}

function addBackdrop(scene) {
  // Bidang latar: langit gradien + matahari sore di celah HUD atas
  // tengah, dua punggungan pegunungan salju berperspektif udara,
  // hutan pinus di belakang atap dan menyusuri sisi arena.
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(150, 62),
    new THREE.MeshBasicMaterial({ map: skyTexture(), fog: false }));
  sky.position.set(0, 17, -58);
  scene.add(sky);
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(3.1, 36),
    new THREE.MeshBasicMaterial({ color: 0xffe9a8, fog: false }));
  sunDisc.position.set(7.5, 12.2, -52);
  const sunHalo = new THREE.Mesh(new THREE.CircleGeometry(5.6, 36),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.32, fog: false }));
  sunHalo.position.set(7.5, 12.2, -52.5);
  scene.add(sunHalo, sunDisc);
  // Punggungan jauh pucat berkabut + punggungan dekat lebih jenuh,
  // cukup tinggi untuk terbaca di atas atap fasad.
  const farPeaks = new THREE.InstancedMesh(new THREE.ConeGeometry(9, 21, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true }), 8);
  for (let i = 0; i < 8; i++) {
    dummy.position.set(-38 + i * 10.5, 9.5 + (i % 3) * 1.8, -44 - (i % 2) * 4);
    dummy.rotation.set(0, i * 0.65, 0);
    dummy.scale.set(1, 0.9 + (i % 3) * 0.3, 1);
    dummy.updateMatrix();
    farPeaks.setMatrixAt(i, dummy.matrix);
    farPeaks.setColorAt(i, color.set(i % 2 ? 0x8fb8e8 : 0xa9cbf0));
  }
  const peaks = new THREE.InstancedMesh(new THREE.ConeGeometry(6.4, 14.5, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true }), 9);
  const snowCaps = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 6.2, 5),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.75, flatShading: true }), 9);
  for (let i = 0; i < 9; i++) {
    const hScale = 1.45 + (i % 3) * 0.42;
    const x = -31 + i * 7.8, z = -30 - (i % 2) * 4;
    dummy.position.set(x, 4.6 * hScale, z);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.scale.set(1, hScale, 1);
    dummy.updateMatrix();
    peaks.setMatrixAt(i, dummy.matrix);
    peaks.setColorAt(i, color.set(i % 2 ? 0x3f7fc4 : 0x5b9bd9));
    dummy.position.set(x, (4.6 + 4.15) * hScale, z);
    dummy.updateMatrix();
    snowCaps.setMatrixAt(i, dummy.matrix);
  }
  // Pinus: punggungan belakang atap + barisan sisi arena menuju
  // foreground untuk kedalaman tepi frame.
  const pines = new THREE.InstancedMesh(new THREE.ConeGeometry(0.95, 3.6, 7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true }), 150);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 1.1, 7),
    new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.9 }), 150);
  for (let i = 0; i < 150; i++) {
    let x, z, baseY = 0;
    if (i < 70) { x = -26 + rnd() * 52; z = -21.5 - rnd() * 4; baseY = 1.6; }
    else { const side = i % 2 ? 1 : -1; x = side * (12.5 + rnd() * 6); z = -18 + rnd() * 30; }
    const sc = 0.85 + rnd() * 1.15;
    dummy.position.set(x, baseY + 1.9 * sc, z);
    dummy.rotation.set(0, rnd() * 3, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    pines.setMatrixAt(i, dummy.matrix);
    pines.setColorAt(i, color.setHSL(0.35 + rnd() * 0.06, 0.88, 0.26 + rnd() * 0.17));
    dummy.position.y = baseY + 0.5 * sc;
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
  }
  const clouds = new THREE.InstancedMesh(new THREE.SphereGeometry(1.9, 12, 9),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true }), 18);
  for (let i = 0; i < 18; i++) {
    dummy.position.set(-34 + i * 4 + rnd() * 2.4, 11.5 + rnd() * 4, -46 + rnd() * 6);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1.9 + rnd() * 1.2, 0.55, 1);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
    clouds.setColorAt(i, color.set(i % 3 ? 0xffffff : 0xffe3c2));
  }
  scene.add(farPeaks, peaks, snowCaps, pines, trunks, clouds);
  // Kilau matahari + pantulan house di permukaan es.
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 26),
    new THREE.MeshBasicMaterial({ color: 0xfff0b8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }));
  glint.rotation.x = -Math.PI / 2;
  glint.rotation.z = 0.1;
  glint.position.set(1.7, 0.045, -2);
  const houseGlow = new THREE.Mesh(new THREE.CircleGeometry(SHEET.houseRadius + 0.9, 44),
    new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false }));
  houseGlow.rotation.x = -Math.PI / 2;
  houseGlow.position.set(0, 0.04, SHEET.houseZ);
  scene.add(glint, houseGlow);
}
export function makeStoneMesh(stone) {
  const group = new THREE.Group();
  const isBoss = Boolean(stone.boss);
  const r = stone.radius * (isBoss ? 2.06 : 1.55);
  const bodyMat = new THREE.MeshStandardMaterial({
    map: graniteTexture(isBoss ? stone.boss.hue : stone.team === "us" ? 190 : 8),
    bumpMap: graniteTexture(isBoss ? stone.boss.hue : stone.team === "us" ? 190 : 8), bumpScale: 0.5,
    roughness: 0.46, metalness: 0.05,
  });
  const profile = [[0.01, 0], [r * 1.08, 0], [r * 1.05, r * 0.34], [r, r * 0.72],
    [r * 0.82, r * (isBoss ? 1.18 : 0.98)], [r * 0.45, r * (isBoss ? 1.42 : 1.12)], [0.01, r * (isBoss ? 1.5 : 1.16)]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 36), bodyMat);
  body.castShadow = isBoss;
  body.receiveShadow = true;
  group.add(body);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(r * 1.32, 28),
    new THREE.MeshBasicMaterial({ color: 0x06283d, transparent: true, opacity: 0.34, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(r * 0.22, 0.055, r * 0.16);
  group.add(blob);
  const teamColor = stone.team === "us" ? 0x0e9aa7 : 0xd62828;
  const band = new THREE.Mesh(new THREE.TorusGeometry(r * 1.0, r * 0.11, 10, 40), M(teamColor, 0.35));
  band.rotation.x = Math.PI / 2;
  band.position.y = r * 0.58;
  group.add(band);
  if (!isBoss) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(r * 0.42, r * 0.13, 10, 24, Math.PI), M(teamColor, 0.35));
    handle.position.y = r * 1.02;
    group.add(handle);
  }
  if (isBoss) addBossFace(group, r);
  group.position.set(stone.x, 0, stone.z);
  return group;
}
function addBossFace(group, r) {
  const dark = M(0x2d2a26, 0.6);
  const rock = new THREE.MeshStandardMaterial({ map: graniteTexture(24), roughness: 0.55 });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(r * 0.175, 14, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xdd8800, emissiveIntensity: 1.1 }));
    eye.position.set(side * r * 0.36, r * 1.02, r * 0.88);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(r * 0.52, r * 0.15, r * 0.18), rock);
    brow.position.set(side * r * 0.37, r * 1.26, r * 0.8);
    brow.rotation.z = side * -0.46;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.19, r * 0.72, 8), rock);
    horn.position.set(side * r * 0.78, r * 1.3, -r * 0.1);
    horn.rotation.z = side * -0.55;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.2, r * 0.55, 5, 10), rock);
    arm.position.set(side * r * 1.08, r * 1.02, r * 0.18);
    arm.rotation.z = side * -0.65;
    const fist = new THREE.Mesh(new THREE.SphereGeometry(r * 0.3, 16, 12), rock);
    fist.position.set(side * r * 1.42, r * 1.38, r * 0.42);
    group.add(eye, brow, horn, arm, fist);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.78, r * 0.17, r * 0.14), dark);
  mouth.position.set(0, r * 0.5, r * 0.94);
  mouth.rotation.z = 0.06;
  group.add(mouth);
  const teeth = new THREE.InstancedMesh(new THREE.ConeGeometry(r * 0.075, r * 0.24, 6), M(0xf7fafc, 0.4), 6);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 6; i++) {
    dummy.position.set((i - 2.5) * r * 0.15, r * 0.4, r * 0.98);
    dummy.rotation.set(Math.PI, 0, 0);
    dummy.updateMatrix();
    teeth.setMatrixAt(i, dummy.matrix);
  }
  group.add(teeth);
  const belt = new THREE.Mesh(new THREE.TorusGeometry(r * 1.04, r * 0.1, 8, 40), M(0x6b4423, 0.7));
  belt.rotation.x = Math.PI / 2;
  belt.position.y = r * 0.24;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.34, r * 0.12),
    new THREE.MeshStandardMaterial({ color: 0xf2b134, roughness: 0.3, metalness: 0.55 }));
  buckle.position.set(0, r * 0.24, r * 1.06);
  group.add(belt, buckle);
}
export function makeSweeper(shirtColor) {
  const group = new THREE.Group();
  group.scale.setScalar(2.08);
  const skin = M(0xb97a56, 0.62);
  const shirt = new THREE.MeshStandardMaterial({ map: graniteTexture(180), color: shirtColor, roughness: 0.72 });
  const pants = M(0x24425c, 0.75);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.46, 6, 14), shirt);
  torso.position.y = 0.98; torso.rotation.x = 0.38;
  const faceTex = canvasTexture((g, w, h) => {
    g.fillStyle = "#b97a56"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1c1c1c";
    g.beginPath(); g.arc(w * 0.42, h * 0.46, 9, 0, 7); g.fill();
    g.beginPath(); g.arc(w * 0.58, h * 0.46, 9, 0, 7); g.fill();
    g.strokeStyle = "#3a2415"; g.lineWidth = 7;
    g.beginPath(); g.moveTo(w * 0.36, h * 0.38); g.lineTo(w * 0.47, h * 0.42); g.stroke();
    g.beginPath(); g.moveTo(w * 0.64, h * 0.38); g.lineTo(w * 0.53, h * 0.42); g.stroke();
    g.fillStyle = "#8a5638";
    g.beginPath(); g.arc(w * 0.5, h * 0.56, 10, 0, 7); g.fill();
    g.fillStyle = "#5e2626"; g.fillRect(w * 0.43, h * 0.68, w * 0.14, 12);
    g.fillStyle = "rgba(232,120,110,0.65)";
    g.beginPath(); g.arc(w * 0.33, h * 0.6, 16, 0, 7); g.fill();
    g.beginPath(); g.arc(w * 0.67, h * 0.6, 16, 0, 7); g.fill();
  }, 256, 256);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 22, 16),
    new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62 }));
  head.position.set(0, 1.58, -0.14);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(shirtColor, 0.65));
  cap.position.set(0, 1.66, -0.14);
  group.add(torso, head, cap);
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.52, 5, 10), pants);
    leg.position.set(side * 0.18, 0.44, side * 0.12);
    leg.rotation.x = side * 0.42;
    
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.42), M(0xf7fafc, 0.5));
    shoe.position.set(side * 0.18, 0.06, side * 0.3 - 0.04);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.44, 5, 10), shirt);
    arm.position.set(side * 0.36, 0.92, -0.48);
    arm.rotation.x = 1.05; arm.rotation.z = side * 0.2;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 9), skin);
    hand.position.set(side * 0.34, 0.72, -0.68);
    group.add(leg, shoe, arm, hand);
  }
  const brush = new THREE.Group();
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.7, 8), M(0x8a5a33, 0.7));
  stick.rotation.x = 0.82; stick.position.set(0, 0.66, -0.7);
  const brushHead = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.16, 0.26), M(0xf2b134, 0.6));
  brushHead.position.set(0, 0.09, -1.22);
  
  brush.add(stick, brushHead);
  group.add(brush);
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24),
    new THREE.MeshBasicMaterial({ color: 0x06283d, transparent: true, opacity: 0.3, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.set(0.1, 0.03, -0.2);
  group.add(blob);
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
    const bossOut = stone.boss && Math.hypot(stone.x, stone.z - SHEET.houseZ) > SHEET.houseRadius + stone.radius * 0.4;
    mesh.position.set(stone.x, bossOut ? 0.38 : 0, stone.z);
    mesh.rotation.z = bossOut ? 0.58 : 0;
    mesh.rotation.x = bossOut ? -0.22 : 0;
    if (!stone.boss) mesh.rotation.y -= stone.spin * 0.02 * (stone.moving ? 1 : 0);
  }
  drawBrushTrails(arena, stones);
}
function drawBrushTrails(arena, stones) {
  arena.trailGroup.clear();
  for (const stone of stones) {
    if (!stone.trail || stone.trail.length < 2) continue;
    const points = stone.trail.map(([x, z]) => new THREE.Vector3(x, 0.07, z));
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 40, stone.boss ? 0.13 : 0.09, 8),
      new THREE.MeshStandardMaterial({
        color: stone.team === "us" ? 0x2ec4b6 : 0xef476f,
        emissive: stone.team === "us" ? 0x0e7c86 : 0x9d1b3a,
        emissiveIntensity: 0.85, transparent: true, opacity: 0.82, roughness: 0.4,
      }),
    );
    arena.trailGroup.add(tube);
  }
}
export function setAimPreview(arena, angle, power, visible) {
  if (!arena.aimGroup) {
    arena.aimGroup = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 8.5),
      new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xcc8800, emissiveIntensity: 0.7, transparent: true, opacity: 0.92 }));
    shaft.position.z = -4.25;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 4),
      new THREE.MeshStandardMaterial({ color: 0xef476f, emissive: 0x9d1b3a, emissiveIntensity: 0.6 }));
    head.rotation.x = -Math.PI / 2;
    head.position.z = -9;
    const stone = makeStoneMesh({ team: "us", radius: SHEET.stoneRadius, boss: null });
    arena.aimGroup.add(shaft, head, stone);
    arena.scene.add(arena.aimGroup);
  }
  arena.aimGroup.visible = visible;
  arena.aimGroup.position.set(0, 0.08, 1.4);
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

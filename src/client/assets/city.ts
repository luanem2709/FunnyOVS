import * as THREE from "three";
import { box, canvasTexture, mergeStatic, std } from "./decor.js";
import { makeSign } from "./officeParts.js";

type Destination = { id: string; name: string };
const blocks = [
  ["library", "automation", "executive", "finance"],
  ["support", "dispatch", "ai-team", "sales"],
  ["lobby", "marketing", "pantry", "meeting"],
];
const heights = [[7, 11, 16, 10], [6, 9, 7, 8], [3, 4, 3, 5]];

// The 16-unit street grid shares one tile including the two half roads on each edge.
function streetTile() {
  const texture = canvasTexture(512, 512, c => {
    c.fillStyle = "#485364";
    c.fillRect(0, 0, 512, 512);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = "#ffd898";
      c.fillRect(121, 2, 270, 2);
      c.fillStyle = "#d4dce0";
      c.fillRect(105, 56, 302, 3);
      for (let i = 0; i < 7; i++) c.fillRect(77, 4 + 8 * i, 22, 4);
      c.fillRect(105, 6, 3, 46);
      c.fillStyle = "#faf7ec";
      for (const x of [155, 325]) {
        c.fillRect(x, 30, 27, 3);
        c.beginPath();
        c.moveTo(x + 33, 31); c.lineTo(x + 22, 24); c.lineTo(x + 22, 38); c.fill();
      }
      c.translate(512, 0); c.rotate(Math.PI / 2);
    }
    c.fillStyle = "#eee6d9";
    c.beginPath(); c.roundRect(64, 64, 384, 384, 21); c.fill();
    c.fillStyle = "#c8cbcc";
    c.beginPath(); c.roundRect(69, 69, 374, 374, 16); c.fill();
    c.fillStyle = "#76829740";
    for (let i = 83; i < 440; i += 23) {
      c.fillRect(i, 70, 1, 372); c.fillRect(70, i, 372, 1);
    }
    c.shadowColor = "#132033aa";
    c.shadowBlur = 30;
    c.fillStyle = "#929da6";
    c.fillRect(118, 118, 276, 276);
  });
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

function facade(style: number) {
  const tex = canvasTexture(256, 256, c => {
    c.fillStyle = ["#e7e0d4", "#33485d", "#bc6b4e", "#e0d3b7"][style];
    c.fillRect(0, 0, 256, 256);
    const inset = [4, 1, 8, 6][style];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
      const x = i * 32 + inset, y = j * 42.67 + inset;
      const tint = (i * 7 + j * 13 + i * j) % 19;
      const g = c.createLinearGradient(0, y, 0, y + 36);
      g.addColorStop(0, tint < 3 ? "#ffdb94" : style === 1 ? "#96c8db" : "#627c8e");
      g.addColorStop(1, tint < 3 ? "#e79858" : tint < 10 ? "#23405a" : "#37576c");
      c.fillStyle = g;
      c.fillRect(x, y, 32 - 2 * inset, 41 - 2 * inset);
      c.fillStyle = "#142a3d90";
      c.fillRect(x, y, 32 - 2 * inset, 4);
      c.fillRect(x + 15 - inset, y, 1.5, 41 - 2 * inset);
      if (style !== 1) c.fillRect(x - 2, y + 41 - 2 * inset, 36 - 2 * inset, 2);
    }
  });
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.16 });
}

export function buildCity(destinations: Destination[]) {
  const root = new THREE.Group();
  root.name = "city";
  const staticProps = new THREE.Group();
  const blocksGroup = new THREE.Group();
  const horizon = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), new THREE.MeshStandardMaterial({color: 0x4099ad}));
  horizon.rotation.x = -Math.PI / 2;
  horizon.position.y = -0.6;
  root.add(horizon);
  const roads = streetTile();
  roads.repeat.set(12, 11);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(192, 176), new THREE.MeshStandardMaterial({ map: roads }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  const facades = [0, 1, 2, 3].map(facade);
  const ivory = std(0xf7efe0), slate = std(0x334459), metal = std(0x8495a6), glass = std(0x24455a);
  const accents = [std(0xf29b4e), std(0x26aeac), std(0xf2705d), std(0x5766ba)];
  const turf = std(0x70ac76), blue = std(0x31bad4), gold = std(0xffc355, 0.5, 0, 0xffa02a, 0.5);
  const leaves = [std(0x26765d), std(0x58a369), std(0x87b958)];
  const canopy = new THREE.DodecahedronGeometry(1);
  function tree(x: number, z: number, s: number, y = 0) {
    const crown = new THREE.Mesh(canopy, leaves[Math.abs(Math.round(x * 5 + z * 2)) % 3]);
    crown.position.set(x, y + 1.55 * s, z);
    crown.scale.set(s * 0.76, s, s * 0.76);
    staticProps.add(crown, box(0.18, 1.3 * s, 0.18, slate, x, y + 0.65 * s, z));
  }
  const labels: THREE.Sprite[] = [];
  function building(x: number, z: number, h: number, seed: number, dest?: Destination) {
    const style = dest?.id === "dispatch" ? 1 : seed % 4;
    const accent = accents[style];
    const w = 7 + seed % 3, d = 6 + (seed + 1) % 3;
    const mass = new THREE.Group();
    const base = dest ? 1.75 : 1;
    mass.add(box(w + 0.4, base, d + 0.4, glass, x, base / 2, z));
    mass.add(box(w + 0.8, 0.23, d + 0.8, ivory, x, base, z));
    const bodyHeight = h - base;
    const floors = Math.ceil(bodyHeight / 6);
    for (let level = 0; level < floors; level++) {
      const offset = level * (style === 1 ? 0.25 : 0.76);
      const y = base + bodyHeight * (level + 0.5) / floors;
      const wall = box(w - offset, bodyHeight / floors, d - offset, facades[style], x, y, z);
      const uv = wall.geometry.getAttribute("uv");
      // Shorter podiums use only a few storeys of the same window atlas.
      const rows = Math.max(1, Math.round(bodyHeight / floors));
      for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * rows / 6);
      mass.add(wall);
      mass.add(box(w - offset + 0.32, 0.23, d - offset + 0.32, ivory, x, y + bodyHeight / floors / 2, z));
    }
    const rw = w - (floors - 1) * (style === 1 ? 0.25 : 0.76);
    const rd = d - (w - rw);
    mass.add(box(rw - 0.48, 0.15, rd - 0.48, metal, x, h + 0.13, z));
    mass.add(box(2.2, 0.98, 1.7, ivory, x + 0.8, h + 0.61, z - 0.9));
    for (let i = 0; i < 3; i++)
      mass.add(box(0.52, 0.32, 1.22, slate, x + i * 0.66, h + 1.2, z - 0.9));
    if (!dest) { blocksGroup.add(mass); return; }
    // A cylindrical research tower, columned library portico and roof landing pad
    // give the central destinations distinct silhouettes from street level.
    if (dest.id === "ai-team") {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 7.7, 32), facades[1]);
      tower.position.set(x, h + 3.8, z);
      mass.add(tower);
      for (let j = 0; j < 5; j++) {
        const belt = new THREE.Mesh(new THREE.CylinderGeometry(3.41, 3.41, 0.17, 32), j === 4 ? accents[1] : ivory);
        belt.position.set(x, h + 1.9 * j, z);
        mass.add(belt);
      }
      h += 7.72;
    }
    if (dest.id === "library") {
      for (const side of [-1, 1]) {
        for (let i = -3; i <= 3; i++) {
          mass.add(box(0.37, h, 0.5, ivory, x + i * 1.1, h / 2, z + side * (d / 2 + 0.6)));
        }
        mass.add(box(7.8, 0.47, 1.3, ivory, x, h, z + side * (d / 2 + 0.55)));
      }
    }
    if (dest.id === "dispatch") {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.24, 32), ivory);
      pad.position.set(x, h + 1.72, z);
      mass.add(pad);
      const paint = new THREE.Mesh(new THREE.CylinderGeometry(1.94, 1.94, 0.08, 32), slate);
      paint.position.set(x, h + 1.86, z);
      mass.add(paint);
      for (const dx of [-0.64, 0.64]) mass.add(box(0.35, 0.06, 2.4, gold, x + dx, h + 1.93, z));
      mass.add(box(1.1, 0.06, 0.33, gold, x, h + 1.93, z));
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 4; i++) {
        mass.add(box(0.17, base, 0.21, ivory, x + (i - 2) * w / 4, base / 2, z + side * (d / 2 + 0.2)));
        mass.add(box(0.21, base, 0.17, ivory, x + side * (w / 2 + 0.2), base / 2, z + (i - 2) * d / 4));
      }
      mass.add(box(w * 0.64, 0.2, 1, accent, x, 1.39, z + side * (d / 2 + 0.56)));
      mass.add(box(1, 0.18, d * 0.64, accent, x + side * (w / 2 + 0.56), 1.4, z));
      if (style === 1) mass.add(box(0.36, h + 0.4, 0.45, ivory, x + side * (rw / 2 - 0.3), h / 2, z + rd / 2));
      if (style === 3) for (let i = 2.6; i < h; i += 1.5)
        mass.add(box(w * 0.9, 0.16, 0.64, ivory, x, i, z + side * d / 2));
    }
    mass.add(box(rw - 1, 0.18, 1.54, ivory, x, h + 0.25, z + rd / 2 - 1.25));
    mass.add(box(rw - 1.25, 0.2, 1.28, seed % 3 ? turf : blue, x, h + 0.28, z + rd / 2 - 1.25));
    if (seed % 3 && dest.id !== "dispatch") for (const i of [-1, 0, 1]) tree(x + i * 1.55, z + rd / 2 - 1.25, 0.45, h + 0.36);
    if (h > 10 && dest.id !== "ai-team") {
      mass.add(box(0.16, 3.6, 0.16, slate, x + 1, h + 2, z - 1));
      mass.add(box(0.21, 0.24, 0.21, gold, x + 1, h + 3.9, z - 1));
    }
    blocksGroup.add(mass);
    const hit = box(w, h, d, new THREE.MeshBasicMaterial({visible:false}), x, h / 2, z, false);
    hit.userData.roomId = dest.id;
    const sign = makeSign(dest.name, 7, 1.75, "#61f2cf");
    sign.position.set(x, h + (dest.id === "dispatch" ? 4.2 : 2.3), z);
    sign.userData.roomId = dest.id;
    labels.push(sign);
    root.add(hit, sign);
  }
  for (let i = -5; i <= 4; i++) for (let j = -5; j <= 4; j++) {
    const x = i * 16 + 8, z = j * 16;
    const seed = (i + 6) * 17 + (j + 6) * 11;
    const id = blocks[j + 1]?.[i + 2];
    const dest = destinations.find(entry => entry.id === id);
    if (j === -2) continue;
    if (dest) building(x, z, heights[j + 1][i + 2], seed, dest);
    else if (seed % 5 === 0 || (j === 2 && Math.abs(i) < 3)) {
      staticProps.add(box(10, 0.1, 10, turf, x, 0.05, z));
      staticProps.add(box(10, 0.12, 1.5, ivory, x, 0.07, z));
      staticProps.add(box(2, 0.12, 10, ivory, x, 0.07, z));
      staticProps.add(box(4, 0.18, 4, blue, x, 0.14, z));
      for (const side of [-1, 1]) for (const k of [-4, -2, 2, 4]) tree(x + k, z + 3 * side, 1.15);
    } else building(x, z, j >= 2 ? 4 + seed % 4 : 6 + seed * 7 % 13, seed);
    for (const side of [-1, 1]) {
      for (const k of [-4, 0, 4]) tree(x + side * 5.25, z + k, 0.8 + 0.11 * (seed % 3));
      if (!dest) continue;
      staticProps.add(box(5, 0.22, 0.9, turf, x - side * 2.6, 0.11, z + side * 5.17));
      for (const k of [1, 2.8, 4.6]) tree(x - side * k, z + side * 5.17, 0.72);
      const sx = x + side * 5.33, sz = z + side * 5.33;
      staticProps.add(box(0.11, 2.6, 0.11, slate, sx, 1.3, sz));
      staticProps.add(box(0.88, 0.12, 0.22, gold, sx + side * 0.36, 2.6, sz));
      staticProps.add(box(0.3, 0.75, 0.3, slate, sx, 1.84, sz));
      staticProps.add(box(0.15, 0.17, 0.35, side === 1 ? accents[2] : accents[1], sx, 2, sz));
    }
  }

  // Quays and bridges line up with the north/south streets.
  staticProps.add(box(192, 0.08, 11.7, std(0x379cb0), 0, 0.045, -32));
  for (const z of [-37.8, -26.2]) staticProps.add(box(192, 0.4, 0.45, ivory, 0, 0.2, z));
  for (let x = -80; x <= 80; x += 16) {
    for (let k = 0; k < 14; k++) {
      staticProps.add(box(0.45 + (k % 3) * 0.28, 0.012, 0.07, blue, x + 3 + (k * 7) % 10, 0.095, -36 + (k * 13 % 17) * 0.5));
    }
    staticProps.add(box(4.4, 0.5, 12.4, slate, x, 0.21, -32));
    staticProps.add(box(0.06, 0.03, 12.4, gold, x, 0.47, -32));
    for (const side of [-1, 1]) {
      staticProps.add(box(0.19, 0.65, 12.4, ivory, x + side * 2.16, 0.47, -32));
      for (const z of [-35, -29]) {
        staticProps.add(box(0.44, 3.1, 0.55, ivory, x + side * 2.16, 1.6, z));
        for (const dir of [-1, 1]) {
          const cable = box(0.09, 0.1, 3.8, ivory, x + side * 2.16, 1.99, z + dir * 1.5);
          cable.rotation.x = dir * 0.67;
          staticProps.add(cable);
        }
      }
    }
  }
  mergeStatic(blocksGroup, root, true);
  mergeStatic(staticProps, root, false);

  // Move the cars as instanced parts, with one draw call per material across all lanes.
  const traffic = Array.from({ length: 32 }, (_, i) => ({
    x: (i % 4) * 32 - 64 + Math.floor(i / 4) * 2,
    z: (Math.floor(i / 8) - 1.5) * 16 + (i % 8 < 4 ? 1 : -1),
    direction: i % 8 < 4 ? 1 : -1,
  }));
  const parts = [
    { w: 2.1, h: 0.45, d: 0.98, y: 0.34, mat: new THREE.MeshStandardMaterial() },
    { w: 1.33, h: 0.39, d: 0.84, y: 0.72, mat: glass },
    { w: 1.87, h: 0.24, d: 1.01, y: 0.18, mat: slate },
  ].map(p => {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(p.w, p.h, p.d), p.mat, traffic.length);
    mesh.frustumCulled = false;
    root.add(mesh);
    return { mesh, y: p.y };
  });
  traffic.forEach((_, i) => parts[0].mesh.setColorAt(i, new THREE.Color([0xffaa29, 0xfef9f1, 0xde5538, 0x3b83a4, 0x72d8bc][i % 5])));
  const matrix = new THREE.Matrix4();
  function update(dt: number) {
    traffic.forEach((car, i) => {
      car.x += car.direction * dt * 3.7;
      if (Math.abs(car.x) > 64) car.x -= car.direction * 128;
      for (const p of parts) p.mesh.setMatrixAt(i, matrix.makeTranslation(car.x, p.y, car.z));
    });
    for (const p of parts) p.mesh.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { root, labels, update, dispose: () => parts.forEach(p => p.mesh.dispose()) };
}

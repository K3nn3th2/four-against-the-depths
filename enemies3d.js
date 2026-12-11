import * as THREE from "./vendor/three.module.min.js";

const SIZE = 192;
const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, flatShading: true, ...extra });
const glow = (color, intensity = 1.4) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

function eyes(group, color, x, y, z, size = 0.07) {
  const material = glow(color, 2);
  for (const side of [-1, 1]) group.add(mesh(new THREE.SphereGeometry(size, 10, 8), material, side * x, y, z));
}

// Each builder returns a group plus an idle(t) function that animates it.
const builders = {
  "Cinder mite"() {
    const g = new THREE.Group();
    const body = mesh(new THREE.IcosahedronGeometry(0.5, 1), mat(0x6b3a2a), 0, 0.55, 0);
    body.scale.set(1.2, 0.85, 1);
    const ember = mesh(new THREE.IcosahedronGeometry(0.28, 0), glow(0xff7a2e, 1.6), 0, 0.95, -0.15);
    g.add(body, ember);
    eyes(g, 0xffd36a, 0.2, 0.7, 0.42);
    const legs = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const leg = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), mat(0x2d1a14), side * 0.5, 0.25, (i >> 1) * 0.35 - 0.3);
      leg.rotation.z = side * 0.9;
      legs.push(leg);
      g.add(leg);
    }
    return { group: g, idle(t) {
      body.scale.y = 0.85 + Math.sin(t * 5) * 0.05;
      ember.material.emissiveIntensity = 1.3 + Math.sin(t * 9) * 0.5;
      ember.position.y = 0.95 + Math.sin(t * 5) * 0.04;
      legs.forEach((leg, i) => { leg.rotation.x = Math.sin(t * 8 + i) * 0.35; });
      g.position.y = Math.abs(Math.sin(t * 3)) * 0.08;
    } };
  },

  "Moss lurker"() {
    const g = new THREE.Group();
    const body = mesh(new THREE.DodecahedronGeometry(0.75, 0), mat(0x4d7a3a), 0, 0.75, 0);
    body.scale.set(1, 1.15, 0.9);
    const moss = mesh(new THREE.SphereGeometry(0.5, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x2f5a2a), 0, 1.25, 0);
    const arms = [-1, 1].map(side => {
      const arm = new THREE.Group();
      arm.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6), mat(0x3d5f30), 0, -0.4, 0));
      arm.position.set(side * 0.8, 1.0, 0.1);
      g.add(arm);
      return arm;
    });
    g.add(body, moss);
    eyes(g, 0xf4f09a, 0.25, 1.0, 0.62, 0.09);
    for (let i = 0; i < 5; i++) {
      const tuft = mesh(new THREE.ConeGeometry(0.1, 0.35, 5), mat(0x6aa04a), Math.cos(i * 1.3) * 0.4, 1.5, Math.sin(i * 1.3) * 0.3);
      g.add(tuft);
    }
    return { group: g, idle(t) {
      body.scale.set(1 + Math.sin(t * 1.6) * 0.04, 1.15 + Math.sin(t * 1.6 + 1) * 0.05, 0.9);
      arms[0].rotation.z = -0.25 + Math.sin(t * 1.4) * 0.18;
      arms[1].rotation.z = 0.25 - Math.sin(t * 1.4 + 1.2) * 0.18;
      g.rotation.y = Math.sin(t * 0.6) * 0.2;
    } };
  },

  "Bone watchman"() {
    const g = new THREE.Group();
    const bone = mat(0xe6dfc8);
    const dark = mat(0x3a3a44);
    const skull = mesh(new THREE.SphereGeometry(0.4, 10, 8), bone, 0, 2.0, 0);
    const jaw = mesh(new THREE.BoxGeometry(0.4, 0.14, 0.34), bone, 0, 1.72, 0.08);
    const ribs = mesh(new THREE.CylinderGeometry(0.4, 0.3, 0.9, 8), bone, 0, 1.2, 0);
    ribs.scale.z = 0.6;
    const hips = mesh(new THREE.BoxGeometry(0.6, 0.2, 0.3), bone, 0, 0.7, 0);
    g.add(skull, jaw, ribs, hips);
    eyes(g, 0xff4a3a, 0.15, 2.03, 0.33, 0.06);
    for (const side of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), bone, side * 0.2, 0.35, 0));
    const spear = new THREE.Group();
    spear.add(mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), mat(0x6b4a2a), 0, 0.3, 0));
    spear.add(mesh(new THREE.ConeGeometry(0.1, 0.4, 6), mat(0xaab0b8, { metalness: 0.6 }), 0, 1.7, 0));
    spear.position.set(0.7, 1.1, 0.2);
    const arm = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6), bone, 0.55, 1.35, 0.1);
    arm.rotation.z = -0.9;
    const shield = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.08, 14), dark, -0.65, 1.2, 0.2);
    shield.rotation.x = Math.PI / 2;
    g.add(spear, arm, shield);
    return { group: g, idle(t) {
      ribs.scale.x = 1 + Math.sin(t * 2) * 0.03;
      skull.rotation.y = Math.sin(t * 0.9) * 0.35;
      jaw.position.y = 1.72 - (Math.sin(t * 2.4) > 0.8 ? 0.06 : 0);
      spear.rotation.z = Math.sin(t * 1.2) * 0.05;
      g.position.y = Math.sin(t * 2) * 0.025;
    } };
  },

  "Lantern wraith"() {
    const g = new THREE.Group();
    const cloak = mesh(new THREE.ConeGeometry(0.75, 2.0, 10, 1, true), mat(0x4b4f8a, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 0, 1.1, 0);
    cloak.geometry.translate(0, 0, 0);
    const hood = mesh(new THREE.SphereGeometry(0.4, 10, 8), mat(0x2a2c52), 0, 2.2, 0);
    g.add(cloak, hood);
    eyes(g, 0x9dfff0, 0.14, 2.2, 0.3, 0.06);
    const lantern = new THREE.Group();
    lantern.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), glow(0xffd36a, 2.2)));
    lantern.add(mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 12), mat(0x222222), 0, 0, 0));
    lantern.position.set(0.8, 1.4, 0.4);
    const arm = mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6), mat(0x3b3e72), 0.55, 1.65, 0.2);
    arm.rotation.z = -0.8;
    const light = new THREE.PointLight(0xffc860, 1.5, 4);
    lantern.add(light);
    g.add(lantern, arm);
    return { group: g, idle(t) {
      g.position.y = 0.2 + Math.sin(t * 1.5) * 0.14;
      cloak.scale.set(1 + Math.sin(t * 2) * 0.06, 1, 1 + Math.cos(t * 2) * 0.06);
      cloak.rotation.y = t * 0.4;
      lantern.position.y = 1.4 + Math.sin(t * 1.5 + 1) * 0.08;
      lantern.rotation.z = Math.sin(t * 2.2) * 0.25;
      light.intensity = 1.5 + Math.sin(t * 8) * 0.4;
    } };
  },

  "Gloom basilisk"() {
    const g = new THREE.Group();
    const scale = mat(0x2f5f5a);
    const belly = mat(0x8aa87a);
    const body = mesh(new THREE.CapsuleGeometry(0.4, 1.3, 4, 8), scale, 0, 0.6, 0);
    body.rotation.z = Math.PI / 2;
    const head = new THREE.Group();
    head.add(mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), scale, 0, 0, 0));
    head.add(mesh(new THREE.BoxGeometry(0.4, 0.1, 0.4), belly, 0, -0.2, 0.05));
    for (const side of [-1, 1]) head.add(mesh(new THREE.SphereGeometry(0.1, 10, 8), glow(0xffe14a, 2), side * 0.22, 0.12, 0.28));
    head.position.set(0.95, 0.9, 0);
    head.rotation.y = Math.PI / 2;
    const tail = new THREE.Group();
    const segments = [];
    for (let i = 0; i < 5; i++) {
      const seg = mesh(new THREE.ConeGeometry(0.3 - i * 0.04, 0.5, 6), scale, 0, 0, 0);
      seg.rotation.z = Math.PI / 2;
      segments.push(seg);
      tail.add(seg);
    }
    g.add(body, head, tail);
    for (let i = 0; i < 5; i++) {
      const spike = mesh(new THREE.ConeGeometry(0.09, 0.3, 5), mat(0xc2b04a), 0.6 - i * 0.35, 1.05 + (i % 2) * 0.03, 0);
      g.add(spike);
    }
    const legs = [];
    for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 6), scale, x, 0.25, z * 0.4);
      legs.push(leg);
      g.add(leg);
    }
    return { group: g, idle(t) {
      body.scale.y = 1 + Math.sin(t * 2) * 0.04;
      head.position.y = 0.9 + Math.sin(t * 1.5) * 0.06;
      head.rotation.x = Math.sin(t * 1.1) * 0.12;
      head.children[0].position.y = Math.sin(t * 3) * 0.01;
      segments.forEach((seg, i) => {
        const swing = Math.sin(t * 2 - i * 0.7) * 0.25 * (i + 1) / 2;
        seg.position.set(-0.95 - i * 0.38, 0.55 - i * 0.04, swing);
        seg.rotation.y = swing;
      });
      legs.forEach((leg, i) => { leg.position.y = 0.25 + Math.max(0, Math.sin(t * 3 + i * 1.6)) * 0.06; });
    } };
  },

  "The Starved Regent"() {
    const g = new THREE.Group();
    const robe = mesh(new THREE.ConeGeometry(1.0, 2.4, 10), mat(0x5a1830), 0, 1.2, 0);
    const chest = mesh(new THREE.CylinderGeometry(0.55, 0.8, 0.9, 8), mat(0x3a0f20), 0, 2.2, 0);
    const skull = mesh(new THREE.SphereGeometry(0.45, 12, 10), mat(0xd9d0b8), 0, 2.95, 0);
    skull.scale.y = 1.1;
    const crown = new THREE.Group();
    const gold = mat(0xe0b040, { metalness: 0.7, roughness: 0.35 });
    crown.add(mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.18, 12), gold));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      crown.add(mesh(new THREE.ConeGeometry(0.07, 0.35, 5), gold, Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4));
    }
    crown.position.y = 3.35;
    g.add(robe, chest, skull, crown);
    eyes(g, 0xff3030, 0.16, 3.0, 0.38, 0.08);
    const arms = [-1, 1].map(side => {
      const arm = new THREE.Group();
      arm.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6), mat(0xd9d0b8), 0, -0.55, 0));
      arm.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(0xd9d0b8), 0, -1.2, 0));
      arm.position.set(side * 0.75, 2.5, 0.1);
      g.add(arm);
      return arm;
    });
    const orb = mesh(new THREE.IcosahedronGeometry(0.22, 1), glow(0xff5a3a, 1.8), 0, 2.1, 1.0);
    const orbLight = new THREE.PointLight(0xff6a3a, 1.2, 4);
    orb.add(orbLight);
    g.add(orb);
    return { group: g, idle(t) {
      g.position.y = 0.15 + Math.sin(t * 1.2) * 0.12;
      robe.scale.set(1 + Math.sin(t * 2) * 0.03, 1, 1 + Math.sin(t * 2) * 0.03);
      arms[0].rotation.z = 0.5 + Math.sin(t * 1.4) * 0.15;
      arms[1].rotation.z = -0.5 - Math.sin(t * 1.4 + 1) * 0.15;
      arms[0].rotation.x = arms[1].rotation.x = -0.6;
      skull.rotation.y = Math.sin(t * 0.8) * 0.25;
      crown.rotation.y = Math.sin(t * 0.8) * 0.25;
      orb.position.set(Math.cos(t * 1.5) * 1.0, 2.1 + Math.sin(t * 2) * 0.15, Math.sin(t * 1.5) * 1.0);
      orb.rotation.y = t * 2;
    } };
  }
};

const fallback = () => builders["Bone watchman"]();

let renderer;
const views = new Set();

function getRenderer() {
  if (renderer) return renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    renderer = null;
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE);
  return renderer;
}

const framing = { "Cinder mite": [5, 0.7], "Moss lurker": [5.6, 1.0], "Gloom basilisk": [8, 0.8], "The Starved Regent": [9, 1.8], "Lantern wraith": [8.6, 1.7], "Bone watchman": [9, 1.5] };

function createView(canvas, name) {
  const { group, idle } = (builders[name] ?? fallback)();
  const scene = new THREE.Scene();
  scene.add(group);
  scene.add(new THREE.HemisphereLight(0xffe6b8, 0x1b1a2a, 1.1));
  const key = new THREE.DirectionalLight(0xffc27a, 2.2);
  key.position.set(-2, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x7aa0ff, 1.0);
  rim.position.set(3, 2, -3);
  scene.add(rim);
  const floor = mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 24), mat(0x2b2a30), 0, -0.06, 0);
  scene.add(floor);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
  const [distance, height] = framing[name] ?? [6.6, 1.2];
  camera.position.set(0, 2.2, distance);
  camera.lookAt(0, height, 0);
  return { canvas, scene, camera, idle, ctx: canvas.getContext("2d") };
}

let frame = 0;
function loop(now) {
  const gl = getRenderer();
  for (const view of views) {
    if (!view.canvas.isConnected) { views.delete(view); continue; }
    if (!gl) continue;
    view.idle(now / 1000);
    gl.render(view.scene, view.camera);
    view.ctx.clearRect(0, 0, SIZE, SIZE);
    view.ctx.drawImage(gl.domElement, 0, 0);
  }
  frame = views.size ? requestAnimationFrame(loop) : 0;
}

// Attach animated 3D models to every <canvas data-enemy="Name"> inside root.
export function mountEnemyViews(root) {
  for (const view of views) if (!view.canvas.isConnected) views.delete(view);
  root.querySelectorAll("canvas[data-enemy]").forEach(canvas => {
    canvas.width = canvas.height = SIZE;
    views.add(createView(canvas, canvas.dataset.enemy));
  });
  if (views.size && !frame) frame = requestAnimationFrame(loop);
}

import * as THREE from "./vendor/three.module.min.js";

const SIZE = 256;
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

function ellipsoid(group, material, position, size, detail = 1) {
  const part = mesh(new THREE.IcosahedronGeometry(1, detail), material, ...position);
  part.scale.set(...size);
  group.add(part);
  return part;
}

function spike(group, material, position, radius, length, rotation = [0, 0, 0]) {
  const part = mesh(new THREE.ConeGeometry(radius, length, 7), material, ...position);
  part.rotation.set(...rotation);
  group.add(part);
  return part;
}

function limb(group, material, from, to, startRadius, endRadius = startRadius) {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const part = mesh(new THREE.CylinderGeometry(endRadius, startRadius, a.distanceTo(b), 7), material);
  part.position.copy(a).add(b).multiplyScalar(0.5);
  part.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
  group.add(part);
  return part;
}

function fangs(group, material, y, z, width, length) {
  for (const side of [-1, 1]) {
    spike(group, material, [side * width, y, z], length * 0.2, length, [0, 0, Math.PI + side * 0.2]);
  }
}

function skullFace(group, scale, eyeColor) {
  const socket = mat(0x171219);
  const bone = mat(0xc8b69b);
  for (const side of [-1, 1]) {
    ellipsoid(group, socket, [side * 0.17 * scale, 0.03 * scale, 0.35 * scale], [0.14 * scale, 0.11 * scale, 0.07 * scale]);
    ellipsoid(group, glow(eyeColor, 1.6), [side * 0.17 * scale, 0.035 * scale, 0.41 * scale], [0.045 * scale, 0.045 * scale, 0.03 * scale]);
    limb(group, bone, [side * 0.04 * scale, 0.16 * scale, 0.37 * scale], [side * 0.31 * scale, 0.11 * scale, 0.30 * scale], 0.04 * scale);
  }
  ellipsoid(group, socket, [0, -0.13 * scale, 0.38 * scale], [0.075 * scale, 0.10 * scale, 0.035 * scale]);
  for (let i = -2; i <= 2; i++) {
    ellipsoid(group, bone, [i * 0.065 * scale, -0.26 * scale, 0.34 * scale], [0.024 * scale, 0.045 * scale, 0.025 * scale], 0);
  }
}

// Each builder returns a group plus an idle(t) function that animates it.
const builders = {
  "Cinder mite"() {
    const g = new THREE.Group();
    const body = mesh(new THREE.IcosahedronGeometry(0.5, 1), mat(0x6b3a2a), 0, 0.55, 0);
    body.scale.set(1.2, 0.85, 1);
    const ember = mesh(new THREE.IcosahedronGeometry(0.28, 0), glow(0xff7a2e, 1.6), 0, 0.95, -0.15);
    g.add(body, ember);
    const shell = mat(0x301b1b);
    const edge = mat(0x8c4a31);
    const fang = mat(0xb4a38c);
    for (const side of [-1, 1]) {
      ellipsoid(g, shell, [side * 0.29, 0.72, 0.17], [0.32, 0.24, 0.48]);
      limb(g, edge, [side * 0.06, 0.93, -0.25], [side * 0.47, 0.70, 0.4], 0.025);
      ellipsoid(g, glow(0xff5420), [side * 0.23, 0.70, 0.65], [0.085, 0.045, 0.04]);
      limb(g, shell, [side * 0.3, 0.48, 0.39], [side * 0.43, 0.29, 0.68], 0.10, 0.035);
      spike(g, fang, [side * 0.32, 0.35, 0.65], 0.06, 0.25, [0.4, 0, Math.PI + side * 0.4]);
      for (let i = 0; i < 3; i++) spike(g, shell, [side * (0.25 + i * 0.1), 0.85 - i * 0.08, -0.18], 0.07, 0.27, [0, 0, -side * 0.65]);
    }
    const legs = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const leg = mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 5), mat(0x2d1a14), side * 0.5, 0.25, (i >> 1) * 0.35 - 0.3);
      leg.rotation.z = side * 0.9;
      limb(leg, shell, [0, -0.18, 0], [side * 0.25, -0.48, 0.12], 0.055, 0.015);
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
    const bark = mat(0x292c1e);
    const leaf = mat(0x405e2c);
    const tooth = mat(0xa6a27d);
    const arms = [-1, 1].map(side => {
      const arm = new THREE.Group();
      arm.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6), mat(0x3d5f30), 0, -0.4, 0));
      ellipsoid(arm, bark, [0, -0.8, 0], [0.18, 0.19, 0.15]);
      for (let i = -1; i <= 1; i++) {
        spike(arm, tooth, [i * 0.11, -1.02, 0.09], 0.05, 0.28, [0.2, 0, Math.PI + i * 0.2]);
      }
      arm.position.set(side * 0.8, 1.0, 0.1);
      g.add(arm);
      return arm;
    });
    g.add(body, moss);
    ellipsoid(g, bark, [0, 0.68, 0.57], [0.49, 0.23, 0.15]);
    for (let i = -3; i <= 3; i++) {
      spike(g, tooth, [i * 0.11, 0.68, 0.72], 0.04, 0.18, [0, 0, Math.PI]);
    }
    for (const side of [-1, 1]) {
      ellipsoid(g, bark, [side * 0.27, 1.02, 0.61], [0.18, 0.12, 0.09]);
      ellipsoid(g, glow(0xc6f14d), [side * 0.27, 1.02, 0.69], [0.09, 0.035, 0.03]);
      limb(g, bark, [side * 0.08, 1.14, 0.69], [side * 0.43, 1.19, 0.53], 0.055);
      for (let i = 0; i < 3; i++) {
        ellipsoid(g, leaf, [side * (0.42 + i * 0.12), 1.15 - i * 0.18, 0.46], [0.14, 0.09, 0.08], 0);
      }
    }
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
    const bone = new THREE.MeshStandardMaterial({ color: 0xcbb28d, roughness: 0.9 });
    const shadedBone = new THREE.MeshStandardMaterial({ color: 0x9b8064, roughness: 1 });
    const hollow = new THREE.MeshStandardMaterial({ color: 0x1a110e, roughness: 1 });
    const sphere = new THREE.SphereGeometry(1, 20, 14);
    const ball = (parent, material, position, size) => {
      const part = mesh(sphere, material, ...position);
      part.scale.set(...size);
      parent.add(part);
      return part;
    };
    const curvedBone = (parent, points, radius, material = bone) => {
      const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      const part = mesh(new THREE.TubeGeometry(curve, 14, radius, 8, false), material);
      parent.add(part);
      return part;
    };
    const longBone = (parent, from, to, radius) => {
      limb(parent, bone, from, to, radius * 0.7, radius * 0.7);
      ball(parent, bone, from, [radius, radius, radius]);
      ball(parent, bone, to, [radius * 1.1, radius * 1.1, radius * 1.1]);
    };

    const torso = new THREE.Group();
    torso.position.y = 1.18;
    g.add(torso);
    for (let i = 0; i < 8; i++) {
      ball(torso, i % 2 ? bone : shadedBone, [0, i * 0.12, -0.09], [0.11, 0.065, 0.11]);
    }
    ball(torso, bone, [0, 0.63, 0.20], [0.09, 0.31, 0.07]);
    for (const side of [-1, 1]) {
      curvedBone(torso, [[0, 0.93, 0.08], [side * 0.22, 1.0, 0.06], [side * 0.48, 1.0, -0.04]], 0.052);
      for (let i = 0; i < 5; i++) {
        const y = 0.83 - i * 0.13;
        const width = 0.43 - i * 0.045;
        curvedBone(torso, [[0, y, -0.09], [side * width * 0.75, y + 0.05, -0.16],
          [side * width, y - 0.04, 0.02], [side * width * 0.72, y - 0.14, 0.20],
          [side * 0.08, y - 0.10, 0.23]], 0.038 - i * 0.002);
      }
      ball(g, bone, [side * 0.25, 1.04, -0.02], [0.22, 0.23, 0.13]);
      curvedBone(g, [[side * 0.08, 0.97, 0.12], [side * 0.20, 0.87, 0.19],
        [side * 0.33, 1.02, 0.05]], 0.065);
    }
    ball(g, shadedBone, [0, 0.99, -0.08], [0.16, 0.19, 0.11]);

    const head = new THREE.Group();
    head.position.set(0, 2.42, 0);
    torso.add(head);
    head.position.y -= torso.position.y;
    ball(head, bone, [0, 0.19, -0.04], [0.39, 0.46, 0.32]);
    ball(head, bone, [0, -0.10, 0.12], [0.30, 0.29, 0.23]);
    for (const side of [-1, 1]) {
      ball(head, hollow, [side * 0.17, 0.06, 0.315], [0.132, 0.115, 0.045]);
      curvedBone(head, [[side * 0.035, 0.16, 0.30], [side * 0.17, 0.19, 0.32],
        [side * 0.32, 0.12, 0.24]], 0.04);
      curvedBone(head, [[side * 0.31, -0.07, 0.20], [side * 0.30, -0.22, 0.25],
        [side * 0.19, -0.29, 0.28]], 0.045);
    }
    const nose = mesh(new THREE.ConeGeometry(0.075, 0.13, 3), hollow, 0, -0.095, 0.347);
    head.add(nose);
    const jaw = new THREE.Group();
    jaw.position.set(0, -0.28, 0.16);
    head.add(jaw);
    ball(jaw, bone, [0, -0.02, 0.02], [0.23, 0.10, 0.17]);
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.045;
      const z = 0.315 - Math.abs(i) * 0.012;
      ball(head, shadedBone, [x, -0.205, z], [0.023, 0.045, 0.025]);
      ball(jaw, bone, [x, 0.025, z - 0.16], [0.021, 0.035, 0.024]);
    }

    const arms = [];
    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      arm.position.set(side * 0.52, 0.96, 0);
      torso.add(arm);
      arms.push(arm);
      ball(arm, bone, [0, 0, 0], [0.16, 0.15, 0.14]);
      longBone(arm, [side * 0.04, -0.06, 0], [side * 0.24, -0.55, 0.04], 0.11);
      ball(arm, shadedBone, [side * 0.24, -0.55, 0.04], [0.11, 0.11, 0.11]);
      longBone(arm, [side * 0.21, -0.60, 0.04], [side * 0.31, -1.05, 0.12], 0.065);
      longBone(arm, [side * 0.30, -0.60, 0.04], [side * 0.40, -1.05, 0.12], 0.055);
      ball(arm, bone, [side * 0.35, -1.11, 0.13], [0.10, 0.11, 0.07]);
      for (let i = 0; i < 4; i++) {
        const x = side * (0.24 + i * 0.072);
        const length = i === 0 || i === 3 ? 0.20 : 0.26;
        curvedBone(arm, [[x, -1.15, 0.15], [x + side * 0.02, -1.26, 0.18],
          [x, -1.15 - length, 0.25]], 0.022);
      }
      curvedBone(arm, [[side * 0.25, -1.10, 0.14], [side * 0.15, -1.19, 0.18],
        [side * 0.14, -1.29, 0.24]], 0.028);
    }

    for (const side of [-1, 1]) {
      const hip = [side * 0.27, 0.91, 0];
      const knee = [side * 0.39, 0.52, 0.16];
      const ankle = [side * 0.36, 0.13, 0.10];
      longBone(g, hip, knee, 0.11);
      ball(g, bone, knee, [0.12, 0.10, 0.09]);
      longBone(g, [side * 0.37, 0.48, 0.14], ankle, 0.075);
      longBone(g, [side * 0.45, 0.47, 0.09], [side * 0.41, 0.14, 0.07], 0.04);
      ball(g, bone, [side * 0.37, 0.07, 0.19], [0.16, 0.07, 0.24]);
      for (let i = 0; i < 4; i++) {
        ball(g, bone, [side * (0.27 + i * 0.065), 0.055, 0.40 - i * 0.025], [0.037, 0.04, 0.11]);
      }
    }
    return { group: g, idle(t) {
      torso.rotation.z = Math.sin(t * 0.8) * 0.035;
      head.rotation.y = Math.sin(t * 0.65) * 0.16;
      head.rotation.z = Math.sin(t * 0.9) * 0.035;
      jaw.rotation.x = 0.04 + Math.max(0, Math.sin(t * 1.8)) * 0.07;
      arms.forEach((arm, i) => { arm.rotation.z = Math.sin(t * 1.2 + i * 1.5) * 0.045; });
      g.position.y = Math.sin(t * 1.6) * 0.015;
    } };
  },

  "Lantern wraith"() {
    const g = new THREE.Group();
    const cloak = mesh(new THREE.ConeGeometry(0.75, 2.0, 10, 1, true), mat(0x4b4f8a, { transparent: true, opacity: 0.8, side: THREE.DoubleSide }), 0, 1.1, 0);
    cloak.geometry.translate(0, 0, 0);
    const hood = mesh(new THREE.SphereGeometry(0.4, 10, 8), mat(0x2a2c52), 0, 2.2, 0);
    g.add(cloak, hood);
    const shadow = mat(0x090d1c);
    const cloth = mat(0x292b4b, { side: THREE.DoubleSide });
    const iron = mat(0x4f5356, { metalness: 0.65 });
    ellipsoid(g, shadow, [0, 2.17, 0.31], [0.29, 0.34, 0.12]);
    eyes(g, 0x76fff0, 0.13, 2.22, 0.42, 0.045);
    for (const side of [-1, 1]) {
      limb(g, cloth, [side * 0.38, 2.35, 0.12], [side * 0.26, 1.87, 0.35], 0.13, 0.06);
      spike(g, cloth, [side * 0.39, 2.45, 0], 0.13, 0.4, [0, 0, -side * 0.45]);
      for (let i = 0; i < 3; i++) {
        spike(g, cloth, [side * (0.25 + i * 0.19), 0.25 + i * 0.025, 0.28], 0.13, 0.5 - i * 0.06, [0, 0, Math.PI + side * 0.12]);
        limb(g, cloth, [side * (0.12 + i * 0.07), 1.66, 0.24], [side * (0.35 + i * 0.13), 0.38, 0.39], 0.035);
      }
    }
    const lantern = new THREE.Group();
    lantern.add(mesh(new THREE.SphereGeometry(0.2, 12, 10), glow(0xffd36a, 2.2)));
    for (const y of [-0.19, 0.19]) {
      const band = mesh(new THREE.TorusGeometry(0.19, 0.025, 6, 12), iron, 0, y, 0);
      band.rotation.x = Math.PI / 2;
      lantern.add(band);
    }
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2;
      limb(lantern, iron, [Math.cos(angle) * 0.16, -0.2, Math.sin(angle) * 0.16], [Math.cos(angle) * 0.16, 0.2, Math.sin(angle) * 0.16], 0.018);
    }
    lantern.add(mesh(new THREE.TorusGeometry(0.12, 0.018, 6, 10, Math.PI), iron, 0, 0.22, 0));
    spike(lantern, iron, [0, -0.26, 0], 0.09, 0.2, [0, 0, Math.PI]);
    lantern.position.set(0.8, 1.4, 0.4);
    const arm = mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6), mat(0x3b3e72), 0.55, 1.65, 0.2);
    arm.rotation.z = -0.8;
    for (let i = 0; i < 4; i++) {
      limb(g, iron, [-0.4 - i * 0.075, 1.4 - i * 0.08, 0.36], [-0.5 - i * 0.075, 1.25 - i * 0.08, 0.36], 0.025);
    }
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
    const plates = mat(0x213b38);
    const horn = mat(0xb5ab78);
    const body = mesh(new THREE.CapsuleGeometry(0.4, 1.3, 4, 8), scale, 0, 0.6, 0);
    body.rotation.z = Math.PI / 2;
    const head = new THREE.Group();
    head.add(mesh(new THREE.BoxGeometry(0.5, 0.35, 0.6), scale, 0, 0, 0));
    head.add(mesh(new THREE.BoxGeometry(0.4, 0.1, 0.4), belly, 0, -0.2, 0.05));
    ellipsoid(head, scale, [0, -0.02, 0.35], [0.24, 0.14, 0.32]);
    for (const side of [-1, 1]) {
      ellipsoid(head, plates, [side * 0.22, 0.15, 0.24], [0.15, 0.09, 0.17]);
      ellipsoid(head, glow(0xffc42b, 1.5), [side * 0.26, 0.13, 0.3], [0.07, 0.045, 0.055]);
      limb(head, horn, [side * 0.2, 0.2, -0.06], [side * 0.38, 0.42, -0.28], 0.08, 0.005);
    }
    fangs(head, horn, -0.17, 0.47, 0.13, 0.19);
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
      spike(g, horn, [0.6 - i * 0.35, 1.04, 0], 0.12, 0.42 - i * 0.025, [0, 0, -0.3]);
      for (const side of [-1, 1]) {
        ellipsoid(g, plates, [0.62 - i * 0.32, 0.77, side * 0.3], [0.19, 0.12, 0.12], 0);
      }
    }
    const legs = [];
    for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) {
      const leg = mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 6), scale, x, 0.25, z * 0.4);
      for (let i = -1; i <= 1; i++) {
        spike(leg, horn, [i * 0.07, -0.25, 0.12], 0.035, 0.15, [Math.PI / 2, 0, 0]);
      }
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
    skullFace(skull, 1.1, 0xff2418);
    const crown = new THREE.Group();
    const gold = mat(0xe0b040, { metalness: 0.7, roughness: 0.35 });
    crown.add(mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.18, 12), gold));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      crown.add(mesh(new THREE.ConeGeometry(0.07, 0.35, 5), gold, Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4));
    }
    crown.position.y = 3.35;
    g.add(robe, chest, skull, crown);
    const goldDark = mat(0x8b632f, { metalness: 0.65 });
    const bone = mat(0xb9a68b);
    for (const side of [-1, 1]) {
      ellipsoid(g, goldDark, [side * 0.56, 2.48, 0], [0.32, 0.15, 0.3]);
      spike(g, goldDark, [side * 0.66, 2.7, 0], 0.12, 0.4, [0, 0, -side * 0.4]);
      for (let i = 0; i < 4; i++) {
        limb(g, bone, [0, 2.48 - i * 0.16, 0.52], [side * (0.4 + i * 0.04), 2.53 - i * 0.16, 0.3], 0.035, 0.02);
      }
      for (let i = 0; i < 4; i++) {
        spike(g, goldDark, [side * (0.35 + i * 0.16), 0.28, 0.65 - i * 0.1], 0.07, 0.3, [0, 0, Math.PI]);
      }
    }
    const arms = [-1, 1].map(side => {
      const arm = new THREE.Group();
      arm.add(mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.2, 6), mat(0xd9d0b8), 0, -0.55, 0));
      arm.add(mesh(new THREE.SphereGeometry(0.15, 8, 6), mat(0xd9d0b8), 0, -1.2, 0));
      for (let i = -1; i <= 1; i++) {
        limb(arm, bone, [i * 0.07, -1.22, 0.08], [i * 0.12, -1.46, 0.2], 0.035, 0.01);
      }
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
let rendererUnavailable = false;
const views = new Set();

function getRenderer() {
  if (renderer) return renderer;
  if (rendererUnavailable) return null;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch (error) {
    console.warn("Enemy models require WebGL; showing icons instead.", error);
    rendererUnavailable = true;
    return null;
  }
  renderer.setPixelRatio(1);
  renderer.setSize(SIZE, SIZE);
  return renderer;
}

const framing = { "Cinder mite": [5, 0.7], "Moss lurker": [5.6, 1.0], "Gloom basilisk": [8, 0.8], "The Starved Regent": [9, 1.8], "Lantern wraith": [8.6, 1.7], "Bone watchman": [6.8, 1.45] };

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
function removeView(view) {
  views.delete(view);
  const geometries = new Set();
  const materials = new Set();
  view.scene.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    }
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
}

function loop(now) {
  const gl = getRenderer();
  for (const view of views) {
    if (!view.canvas.isConnected) { removeView(view); continue; }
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
  for (const view of views) if (!view.canvas.isConnected) removeView(view);
  const canvases = root.querySelectorAll("canvas[data-enemy]");
  if (!canvases.length) return;
  if (!getRenderer()) return;
  canvases.forEach(canvas => {
    if ([...views].some(view => view.canvas === canvas)) return;
    canvas.width = canvas.height = SIZE;
    views.add(createView(canvas, canvas.dataset.enemy));
  });
  if (views.size && !frame) frame = requestAnimationFrame(loop);
}

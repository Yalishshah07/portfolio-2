import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * The nine things inside the laptop, modelled from simple shapes so there is
 * nothing to download. Each builder returns a group about 1.3 units across,
 * facing the camera. `group.userData.tick(t, hot)` animates it, if it moves.
 */
const C = {
  crimson: 0xa31f38,
  deep: 0x5c1020,
  cream: 0xf3e4c8,
  gold: 0xe0a84f,
  ink: 0x1d1216,
  steel: 0xb9b2b0,
};

const mat = (color, roughness = 0.5, metalness = 0, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
const rounded = (w, h, d, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r);
const ball = (r) => new THREE.SphereGeometry(r, 28, 20);
const rod = (a, b, h, n = 24) => new THREE.CylinderGeometry(a, b, h, n);

/** Adds a mesh: add(parent, geometry, material, [x, y, z], [rx, ry, rz], scale) */
const add = (parent, geo, material, at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1]) => {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(...at);
  mesh.rotation.set(...turn);
  mesh.scale.set(...scale);
  parent.add(mesh);
  return mesh;
};

const picture = (w, h, draw) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

function education() {
  const g = new THREE.Group();
  const cloth = mat(C.crimson, 0.65);
  const gold = mat(C.gold, 0.35, 0.5);
  const cap = new THREE.Group();
  cap.rotation.set(0.5, 0.25, -0.08);
  g.add(cap);
  add(cap, rod(0.4, 0.45, 0.4, 32), mat(C.deep, 0.7), [0, -0.2, 0]);
  add(cap, rod(0.455, 0.455, 0.06, 32), gold, [0, -0.38, 0]);
  add(cap, rounded(1.12, 0.07, 1.12, 0.03), cloth, [0, 0.03, 0], [0, Math.PI / 4, 0]);
  add(cap, rod(0.05, 0.05, 0.05), gold, [0, 0.09, 0]);
  add(cap, rod(0.014, 0.014, 0.74, 8), gold, [0.3, 0.08, 0.22], [0, -0.63, Math.PI / 2]);
  const tassel = new THREE.Group();
  tassel.position.set(0.6, 0.07, 0.44);
  cap.add(tassel);
  add(tassel, rod(0.014, 0.014, 0.28, 8), gold, [0, -0.14, 0]);
  add(tassel, ball(0.045), gold, [0, -0.28, 0]);
  add(tassel, rod(0.03, 0.075, 0.22, 12), gold, [0, -0.4, 0]);
  g.userData.tick = (t) => (tassel.rotation.z = Math.sin(t * 2.1) * 0.22);
  return g;
}

function code() {
  const g = new THREE.Group();
  const shell = mat(C.cream, 0.55);
  const tex = picture(512, 384, (c, w, h) => {
    c.fillStyle = '#1a070c';
    c.fillRect(0, 0, w, h);
    c.font = '600 41px ui-monospace, Consolas, monospace';
    [
      ['def', '#e8536b', ' night():', '#f3e4c8'],
      ['  while', '#e8536b', ' awake:', '#f3e4c8'],
      ['    build', '#e0a84f', '()', '#f3e4c8'],
      ['  return', '#e8536b', ' sunrise', '#e0a84f'],
    ].forEach(([a, ca, b, cb], i) => {
      c.fillStyle = ca;
      c.fillText(a, 46, 98 + i * 68);
      c.fillStyle = cb;
      c.fillText(b, 46 + c.measureText(a).width, 98 + i * 68);
    });
    c.fillStyle = 'rgba(0,0,0,.22)';
    for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 2);
  });
  add(g, rounded(1.16, 0.94, 0.62, 0.1), shell, [0, 0.16, 0]);
  add(g, rounded(0.8, 0.66, 0.36, 0.1), mat(0xd9c8a8, 0.6), [0, 0.16, -0.38]);
  add(g, rounded(0.98, 0.74, 0.06, 0.05), mat(C.ink, 0.4), [0, 0.2, 0.3]);
  add(g, new THREE.PlaneGeometry(0.88, 0.64), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [0, 0.2, 0.336]);
  const lamp = add(g, ball(0.022), mat(C.crimson, 0.4, 0, { emissive: 0xff3048 }), [0.46, -0.235, 0.31]);
  add(g, rod(0.2, 0.3, 0.12), shell, [0, -0.36, 0]);
  const keys = new THREE.Group();
  keys.position.set(0, -0.48, 0.42);
  keys.rotation.x = 0.24;
  g.add(keys);
  add(keys, rounded(1.1, 0.07, 0.36, 0.03), shell);
  const cap = rounded(0.078, 0.05, 0.078, 0.015);
  const inst = new THREE.InstancedMesh(cap, mat(0xffffff, 0.6), 33);
  const at = new THREE.Matrix4();
  for (let i = 0; i < 33; i++) {
    inst.setMatrixAt(i, at.makeTranslation(-0.47 + (i % 11) * 0.094, 0.05, -0.1 + Math.floor(i / 11) * 0.1));
    inst.setColorAt(i, new THREE.Color(i === 21 || i === 0 ? C.crimson : 0xfff6e2));
  }
  keys.add(inst);
  g.userData.tick = (t) => (lamp.visible = t % 1.2 < 0.8);
  return g;
}

function cinema() {
  const g = new THREE.Group();
  const face = picture(512, 340, (c, w, h) => {
    c.fillStyle = '#20100f';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = c.fillStyle = '#f3e4c8';
    c.lineWidth = 5;
    c.strokeRect(20, 20, w - 40, h - 40);
    for (const [x, y, x2, y2] of [[20, 190, w - 20, 190], [190, 190, 190, h - 20], [345, 190, 345, h - 20]]) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x2, y2);
      c.stroke();
    }
    c.font = '120px "Bebas Neue", sans-serif';
    c.fillText('SE7EN', 44, 152);
    c.font = '600 24px "Instrument Sans", sans-serif';
    ['Scene', 'Take', 'Roll'].forEach((s, i) => c.fillText(s, [40, 208, 363][i], 226));
    c.font = '78px "Bebas Neue", sans-serif';
    c.fillStyle = '#e8536b';
    ['7', '1', 'IV'].forEach((s, i) => c.fillText(s, [40, 208, 363][i], 302));
  });
  const stripes = picture(512, 64, (c, w, h) => {
    c.fillStyle = '#20100f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f3e4c8';
    for (let x = -60; x < w; x += 104) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x + 52, h);
      c.lineTo(x + 100, 0);
      c.lineTo(x + 48, 0);
      c.fill();
    }
  });
  const dark = mat(0x2a1517, 0.6);
  const front = (map) => [dark, dark, dark, dark, mat(0xffffff, 0.6, 0, { map }), dark];
  g.rotation.set(0.05, 0.3, -0.05);
  add(g, new THREE.BoxGeometry(1.22, 0.8, 0.07), front(face), [0, -0.16, 0]);
  add(g, new THREE.BoxGeometry(1.22, 0.15, 0.08), front(stripes), [0, 0.33, 0.005]);
  const arm = new THREE.Group();
  arm.position.set(-0.6, 0.43, 0);
  g.add(arm);
  add(arm, new THREE.BoxGeometry(1.22, 0.15, 0.08), front(stripes), [0.6, 0.06, 0.005]);
  add(g, rod(0.05, 0.05, 0.12), mat(C.gold, 0.3, 0.7), [-0.56, 0.4, 0], [Math.PI / 2, 0, 0]);
  g.userData.tick = (t, hot) => {
    const beat = t % 3.4;
    let snap = beat < 0.16 ? 1 - beat / 0.16 : Math.min(1, (beat - 0.16) * 1.4);
    // In the popup a right answer claps it
    if (g.userData.clap) {
      const since = (performance.now() - g.userData.clap) / 1000;
      snap = since < 0.12 ? 1 - since / 0.12 : Math.min(1, Math.max(0, since - 0.3) * 2.5);
    }
    arm.rotation.z = 0.06 + snap * (0.34 + hot * 0.16);
  };
  return g;
}

function music() {
  const g = new THREE.Group();
  g.rotation.set(-0.12, -0.3, 0.04);
  const sleeve = picture(384, 384, (c, w) => {
    c.fillStyle = '#a31f38';
    c.fillRect(0, 0, w, w);
    for (let i = 7; i > 0; i--) {
      c.fillStyle = i % 2 ? '#f3e4c8' : '#a31f38';
      c.beginPath();
      c.arc(150, 235, i * 24, 0, 7);
      c.fill();
    }
    c.fillStyle = '#f3e4c8';
    c.font = '58px "Bebas Neue", sans-serif';
    c.fillText('AFTER MIDNIGHT', 26, 66);
  });
  const side = mat(C.deep, 0.7);
  add(g, new THREE.BoxGeometry(1.12, 1.12, 0.05), [side, side, side, side, mat(0xffffff, 0.65, 0, { map: sleeve }), side], [-0.14, 0, 0]);
  const grooves = picture(512, 512, (c, w) => {
    c.fillStyle = '#171013';
    c.fillRect(0, 0, w, w);
    for (let r = 92; r < 250; r += 5) {
      c.strokeStyle = `rgba(255,236,214,${0.05 + (r % 25 === 2 ? 0.12 : 0.04)})`;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(256, 256, r, 0, 7);
      c.stroke();
    }
    c.fillStyle = '#e0a84f';
    c.beginPath();
    c.arc(256, 256, 84, 0, 7);
    c.fill();
    c.fillStyle = '#3a0b16';
    c.font = '44px "Bebas Neue", sans-serif';
    c.textAlign = 'center';
    c.fillText('LET IT', 256, 236);
    c.fillText('HAPPEN', 256, 306);
    c.beginPath();
    c.arc(256, 256, 9, 0, 7);
    c.fill();
  });
  const disc = new THREE.Group();
  disc.position.set(0.3, 0.02, 0.07);
  g.add(disc);
  const vinyl = mat(0x171013, 0.28, 0.1);
  add(disc, rod(0.53, 0.53, 0.035, 56), [vinyl, mat(0xffffff, 0.5, 0, { map: grooves, envMapIntensity: 0.5 }), vinyl], [0, 0, 0], [Math.PI / 2, 0, 0]);
  let last = 0;
  g.userData.tick = (t, hot) => {
    disc.rotation.z -= (t - last) * (0.9 + hot * 4);
    last = t;
  };
  return g;
}

function anime() {
  const g = new THREE.Group();
  g.scale.setScalar(0.92);
  const orange = mat(0xd9541f, 0.35, 0.25);
  const shirt = mat(C.cream, 0.7);
  const dark = mat(C.ink, 0.6);
  const steel = mat(0xd8d2cc, 0.28, 0.7);
  // Body
  for (const s of [-1, 1]) {
    add(g, rod(0.095, 0.1, 0.3, 16), dark, [s * 0.12, -0.66, 0]);
    add(g, rounded(0.19, 0.12, 0.28, 0.05), mat(C.crimson, 0.5), [s * 0.12, -0.84, 0.05]);
    add(g, new THREE.CapsuleGeometry(0.075, 0.22, 4, 12), shirt, [s * 0.31, -0.35, 0.03], [0, 0, s * 0.42]);
    add(g, ball(0.075), mat(0xedc39c, 0.6), [s * 0.385, -0.52, 0.05]);
  }
  add(g, rounded(0.48, 0.44, 0.3, 0.1), shirt, [0, -0.34, 0]);
  add(g, rounded(0.07, 0.28, 0.03, 0.01), dark, [0, -0.33, 0.155]);
  add(g, rounded(0.49, 0.09, 0.31, 0.03), dark, [0, -0.53, 0]);
  // Chainsaw head
  const head = new THREE.Group();
  head.position.y = 0.2;
  g.add(head);
  add(head, ball(0.4), orange, [0, 0, 0], [0, 0, 0], [1, 0.9, 0.95]);
  add(head, rounded(0.64, 0.2, 0.42, 0.08), mat(0x3a1a12, 0.5), [0, -0.17, 0.12]);
  const tooth = new THREE.ConeGeometry(0.045, 0.12, 4);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.08;
    add(head, tooth, shirt, [x, -0.11, 0.335 - Math.abs(x) * 0.12], [Math.PI, 0, 0]);
    if (i < 6) add(head, tooth, shirt, [x + 0.04, -0.215, 0.335 - Math.abs(x) * 0.12]);
  }
  const glow = mat(0xffd34d, 0.4, 0, { emissive: 0xffa51f, emissiveIntensity: 0.9 });
  for (const s of [-1, 1]) add(head, ball(0.07), glow, [s * 0.17, 0.05, 0.335], [0, 0, s * 0.35], [1.35, 0.6, 0.5]);
  add(head, new THREE.TorusGeometry(0.2, 0.035, 10, 24, Math.PI), dark, [0, 0.31, -0.08], [0, Math.PI / 2, 0]);
  const blade = new THREE.Group();
  blade.position.set(0, 0.17, 0.3);
  blade.rotation.x = 0.62;
  head.add(blade);
  add(blade, rounded(0.045, 0.66, 0.2, 0.02), steel, [0, 0.3, 0]);
  const nib = new THREE.ConeGeometry(0.04, 0.08, 4);
  const teeth = [];
  for (let i = 0; i < 7; i++) {
    teeth.push(add(blade, nib, steel, [0, 0.04 + i * 0.09, 0.13], [Math.PI / 2, 0, 0]));
    teeth.push(add(blade, nib, steel, [0, 0.04 + i * 0.09, -0.13], [-Math.PI / 2, 0, 0]));
  }
  g.userData.tick = (t, hot) => {
    const rev = hot * 0.012;
    head.position.x = Math.sin(t * 90) * rev;
    teeth.forEach((m, i) => (m.position.y = 0.04 + ((Math.floor(i / 2) + (i % 2 ? 1 : 0) + t * (0.6 + hot * 9) * (i % 2 ? -1 : 1) + 700) % 7) * 0.09));
  };
  return g;
}

function games() {
  const g = new THREE.Group();
  g.rotation.set(-0.5, 0.25, 0.1);
  const body = mat(C.cream, 0.42);
  const dark = mat(C.ink, 0.45);
  const red = mat(C.crimson, 0.35);
  add(g, rounded(1.02, 0.5, 0.24, 0.12), body, [0, 0.06, 0]);
  for (const s of [-1, 1]) {
    add(g, new THREE.CapsuleGeometry(0.19, 0.38, 8, 20), body, [s * 0.5, -0.12, 0], [0.12, 0, s * 0.42], [1, 1, 0.82]);
    add(g, rounded(0.3, 0.09, 0.14, 0.04), red, [s * 0.36, 0.34, -0.04]);
    add(g, rod(0.13, 0.13, 0.05), dark, [s * 0.2, -0.07, 0.125], [Math.PI / 2, 0, 0]);
    add(g, rod(0.05, 0.05, 0.1), dark, [s * 0.2, -0.07, 0.17], [Math.PI / 2, 0, 0]);
    add(g, ball(0.09), dark, [s * 0.2, -0.07, 0.22], [0, 0, 0], [1, 1, 0.45]);
  }
  add(g, rounded(0.25, 0.08, 0.06, 0.02), dark, [-0.42, 0.13, 0.13]);
  add(g, rounded(0.08, 0.25, 0.06, 0.02), dark, [-0.42, 0.13, 0.13]);
  const gold = mat(C.gold, 0.3, 0.2);
  [[0, 0.1], [0, -0.1], [0.1, 0], [-0.1, 0]].forEach(([x, y], i) =>
    add(g, rod(0.045, 0.045, 0.05), i % 2 ? gold : red, [0.42 + x, 0.13 + y, 0.135], [Math.PI / 2, 0, 0])
  );
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.035 : 0.082;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const badge = add(g, new THREE.ExtrudeGeometry(star, { depth: 0.02, bevelEnabled: false }), mat(C.gold, 0.3, 0.5, { emissive: 0xe0a84f, emissiveIntensity: 0.3 }), [0, 0.16, 0.12]);
  const amber = new THREE.Color(0xe0a84f);
  const siren = [new THREE.Color(0xff2a45), new THREE.Color(0x3b7bff)];
  g.userData.tick = (t) => {
    // `level` is the wanted level in the popup: the star grows and the sirens start
    const level = g.userData.level ?? 0;
    const beat = Math.sin(t * (3 + level * 2.4));
    badge.material.emissive.copy(level ? siren[beat > 0 ? 0 : 1] : amber);
    badge.material.emissiveIntensity = 0.25 + Math.abs(beat) * (0.5 + level * 0.3);
    badge.scale.setScalar(1 + level * 0.13);
    g.position.x = level > 2 ? Math.sin(t * 60) * 0.004 * level : 0;
  };
  return g;
}

function mountains() {
  const g = new THREE.Group();
  g.rotation.set(0.16, -0.25, 0);
  const rock = mat(0x6d3b41, 0.9, 0, { flatShading: true });
  const far = mat(0x4b232b, 0.9, 0, { flatShading: true });
  const snow = mat(C.cream, 0.75, 0, { flatShading: true });
  const peak = (m, x, z, r, h, turn) => {
    add(g, new THREE.ConeGeometry(r, h, 6), m, [x, -0.5 + h / 2, z], [0, turn, 0]);
    add(g, new THREE.ConeGeometry(r * 0.37, h * 0.35, 6), snow, [x, -0.5 + h * 0.845, z], [0, turn, 0]);
  };
  add(g, rod(0.8, 0.7, 0.14, 9), mat(0x321219, 0.9, 0, { flatShading: true }), [0, -0.56, 0]);
  peak(rock, -0.12, -0.16, 0.5, 1.2, 0.3);
  peak(far, 0.36, -0.22, 0.38, 0.84, 1);
  peak(far, -0.5, -0.1, 0.27, 0.56, 0.6);
  const road = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 4, 40), mat(0x1c0d10, 0.9));
  road.rotation.x = Math.PI / 2;
  road.scale.z = 0.25;
  road.position.y = -0.48;
  g.add(road);
  const track = new THREE.Group();
  track.position.y = -0.46;
  g.add(track);
  const bike = new THREE.Group();
  bike.position.z = 0.56;
  bike.scale.setScalar(1.25);
  track.add(bike);
  const tyre = mat(0x120b0d, 0.7);
  const red = mat(0xd02a44, 0.3, 0.1);
  const wheels = [-0.14, 0.14].map((x) => {
    add(bike, rod(0.03, 0.03, 0.04, 10), mat(C.steel, 0.3, 0.8), [x, 0.085, 0], [Math.PI / 2, 0, 0]);
    return add(bike, new THREE.TorusGeometry(0.068, 0.024, 8, 20), tyre, [x, 0.085, 0]);
  });
  add(bike, rounded(0.17, 0.08, 0.06, 0.02), mat(C.steel, 0.35, 0.7), [0, 0.12, 0]);
  add(bike, rounded(0.14, 0.07, 0.07, 0.03), red, [0.03, 0.19, 0]);
  add(bike, rounded(0.14, 0.035, 0.06, 0.015), tyre, [-0.09, 0.19, 0], [0, 0, 0.12]);
  add(bike, rod(0.01, 0.01, 0.2, 8), mat(C.steel, 0.3, 0.8), [0.115, 0.17, 0], [0, 0, 0.35]);
  add(bike, rod(0.01, 0.01, 0.15, 8), tyre, [0.08, 0.27, 0], [Math.PI / 2, 0, 0]);
  add(bike, ball(0.026), mat(0xffefc4, 0.3, 0, { emissive: 0xffd88a, emissiveIntensity: 1.5 }), [0.125, 0.22, 0]);
  // Switchbacks up the big peak, for the popup's ride
  const climb = new THREE.CatmullRomCurve3(
    Array.from({ length: 60 }, (_, i) => {
      const p = i / 59;
      const y = p * 1.17;
      const around = Math.cos(p * Math.PI * 5) * -0.95 * (1 - p * 0.35);
      const r = 0.5 * (1 - y / 1.2) + 0.035;
      return new THREE.Vector3(-0.12 + Math.sin(around) * r, -0.5 + y, -0.16 + Math.cos(around) * r);
    })
  );
  const trail = new THREE.Group();
  trail.visible = false;
  g.add(trail);
  add(trail, new THREE.TubeGeometry(climb, 160, 0.011, 5), mat(C.gold, 0.6, 0, { emissive: C.gold, emissiveIntensity: 0.35 }));
  add(trail, rod(0.009, 0.009, 0.26, 6), mat(C.cream), [-0.12, 0.8, -0.16]);
  add(trail, rounded(0.15, 0.09, 0.012, 0.005), mat(0xe0324f, 0.5, 0, { emissive: 0xa31f38, emissiveIntensity: 0.5 }), [-0.04, 0.88, -0.16]);

  g.userData.tick = (t, hot) => {
    const ride = g.userData.ride;
    if (ride !== undefined) {
      if (!trail.visible) {
        trail.visible = true;
        road.visible = false;
        g.add(bike);
        bike.scale.setScalar(0.78);
      }
      climb.getPointAt(ride, bike.position);
      const way = climb.getTangentAt(ride);
      const right = way.x >= 0;
      bike.rotation.set(0, right ? 0 : Math.PI, Math.atan2(way.y, Math.abs(way.x)) * 0.8);
      bike.position.z += 0.03;
      wheels.forEach((w) => (w.rotation.z = -ride * 90));
      return;
    }
    track.rotation.y = Math.sin(t * (0.55 + hot * 0.002)) * 0.75;
    bike.rotation.y = Math.cos(t * 0.55) > 0 ? 0 : Math.PI;
    wheels.forEach((w) => (w.rotation.z = -t * 9));
  };
  return g;
}

function pet() {
  const g = new THREE.Group();
  g.rotation.y = 0.22;
  const tan = mat(0xc98646, 0.8);
  const black = mat(0x2b1b16, 0.8);
  const light = mat(0xeec48f, 0.85);
  // Sitting body
  add(g, ball(0.36), black, [0, -0.34, -0.08], [0.2, 0, 0], [0.92, 1.15, 0.95]);
  add(g, ball(0.28), light, [0, -0.26, 0.1], [0, 0, 0], [0.88, 1.15, 0.72]);
  for (const s of [-1, 1]) {
    add(g, ball(0.2), tan, [s * 0.25, -0.58, 0.02], [0, 0, 0], [0.8, 0.9, 1.25]);
    add(g, new THREE.CapsuleGeometry(0.075, 0.36, 4, 14), tan, [s * 0.13, -0.5, 0.22]);
    add(g, rounded(0.17, 0.1, 0.22, 0.045), light, [s * 0.13, -0.75, 0.28]);
  }
  const tail = new THREE.Group();
  tail.position.set(0.12, -0.62, -0.32);
  g.add(tail);
  add(tail, new THREE.CapsuleGeometry(0.075, 0.42, 4, 12), black, [0.24, 0.1, 0], [0, 0, -1.05]);
  add(g, new THREE.TorusGeometry(0.225, 0.035, 10, 32), mat(C.crimson, 0.45), [0, -0.02, 0.01], [Math.PI / 2 - 0.15, 0, 0]);
  add(g, rod(0.055, 0.055, 0.02), mat(C.gold, 0.25, 0.8), [0, -0.09, 0.26], [Math.PI / 2, 0, 0]);
  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.28, 0.06);
  g.add(head);
  add(head, ball(0.33), tan, [0, 0, 0], [0, 0, 0], [1, 0.94, 0.94]);
  add(head, ball(0.325), black, [0, 0.055, -0.055], [0, 0, 0], [1.01, 0.98, 0.96]);
  add(head, rounded(0.25, 0.19, 0.3, 0.08), black, [0, -0.085, 0.32]);
  add(head, rounded(0.2, 0.08, 0.22, 0.035), light, [0, -0.185, 0.29]);
  add(head, ball(0.05), mat(0x0c0708, 0.2), [0, -0.01, 0.475], [0, 0, 0], [1.25, 0.85, 0.8]);
  add(head, rounded(0.085, 0.14, 0.025, 0.012), mat(0xe0637a, 0.5), [0, -0.265, 0.4], [-0.15, 0, 0]);
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(s * 0.19, 0.22, -0.02);
    ear.rotation.z = -s * 0.16;
    head.add(ear);
    ears.push(ear);
    add(ear, new THREE.ConeGeometry(0.13, 0.36, 20), black, [0, 0.14, 0], [0, 0, 0], [1, 1, 0.55]);
    add(ear, new THREE.ConeGeometry(0.08, 0.26, 20), light, [0, 0.11, 0.04], [0, 0, 0], [1, 1, 0.5]);
    add(head, ball(0.062), mat(0x140b0a, 0.15), [s * 0.135, 0.055, 0.275]);
    add(head, ball(0.018), new THREE.MeshBasicMaterial({ color: 0xffffff }), [s * 0.135 + 0.022, 0.082, 0.33]);
    add(head, ball(0.045), tan, [s * 0.13, 0.155, 0.245], [0, 0, 0], [1.2, 0.6, 0.6]);
  }
  g.userData.tick = (t, hot) => {
    tail.rotation.z = Math.sin(t * (5 + Math.round(hot) * 9)) * (0.16 + hot * 0.24);
    head.rotation.z = Math.sin(t * 0.8) * 0.06 + hot * 0.16;
    ears[0].rotation.x = Math.max(0, Math.sin(t * 1.7) - 0.9) * 4;
  };
  return g;
}

function debating() {
  const g = new THREE.Group();
  const mic = new THREE.Group();
  mic.rotation.set(0.3, 0, -0.5);
  mic.scale.setScalar(1.06);
  g.add(mic);
  const steel = mat(0xcfc5bd, 0.3, 0.8);
  add(mic, ball(0.3), mat(0x4a3c3c, 0.5, 0.5), [0, 0.42, 0], [0, 0, 0], [1, 1.08, 1]);
  const mesh = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.SphereGeometry(0.308, 22, 16)),
    new THREE.LineBasicMaterial({ color: 0xe9dccb, transparent: true, opacity: 0.75 })
  );
  mesh.position.y = 0.42;
  mesh.scale.y = 1.08;
  mic.add(mesh);
  add(mic, rod(0.315, 0.315, 0.09, 40), mat(C.gold, 0.25, 0.8), [0, 0.4, 0]);
  add(mic, rod(0.24, 0.17, 0.14, 32), steel, [0, 0.09, 0]);
  add(mic, rod(0.165, 0.115, 0.82, 32), mat(C.crimson, 0.35, 0.15), [0, -0.38, 0]);
  add(mic, rod(0.118, 0.118, 0.07, 32), mat(C.gold, 0.25, 0.8), [0, -0.8, 0]);
  add(mic, rounded(0.07, 0.15, 0.05, 0.02), steel, [0, -0.16, 0.15]);
  // Sound coming off it
  const waves = [0, 1, 2].map((i) =>
    add(g, new THREE.TorusGeometry(0.28 + i * 0.15, 0.014, 6, 24, 1.1), new THREE.MeshBasicMaterial({ color: C.gold, transparent: true }), [0.3, 0.4, 0.05], [0, 0, 0.05])
  );
  g.userData.tick = (t, hot) =>
    waves.forEach((w, i) => (w.material.opacity = Math.max(0, Math.sin(t * (2.6 + hot * 0.01) - i * 0.8)) * 0.8));
  return g;
}

export const OBJECTS = { education, code, cinema, music, anime, games, mountains, pet, debating };

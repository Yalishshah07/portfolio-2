import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OBJECTS } from './memoryObjects.js';

/**
 * Inside the laptop: Yalish in a crystal, tied by crackling threads to the nine
 * things that made him. Only draws while the laptop is open.
 */
const FOV = 34;
const DIST = 13;
const VIEW_H = 2 * DIST * Math.tan(THREE.MathUtils.degToRad(FOV / 2));

// Where each thing floats, as a share of half the screen: [x, y, size]
const WIDE = {
  education: [-0.37, 0.56, 1],
  music: [-0.76, 0.56, 1.05],
  pet: [-0.45, -0.12, 1.1],
  code: [-0.72, -0.56, 1.05],
  games: [0.37, 0.56, 1],
  mountains: [0.76, 0.48, 1.12],
  debating: [0.5, -0.06, 0.95],
  cinema: [0.8, -0.34, 1],
  anime: [0.42, -0.66, 1],
};
const TALL = {
  education: [-0.64, 0.68, 1],
  music: [0, 0.7, 1],
  games: [0.64, 0.68, 1],
  pet: [-0.68, 0.28, 1.05],
  mountains: [0.68, 0.28, 1.05],
  code: [-0.69, -0.12, 1],
  debating: [0.69, -0.12, 0.95],
  cinema: [-0.45, -0.51, 1],
  anime: [0.45, -0.51, 1.05],
};

const LINK = `
uniform vec3 uFrom[9], uTo[9];
uniform float uHot[9];
uniform float uTime, uGrow, uSize;
attribute float aT, aSide, aSeed, aWho;
varying float vAlpha;
varying vec3 vTint;
uniform vec3 uTints[3];
float h(float n) { return fract(sin(n * 91.345 + aSeed * 47.12) * 47453.5453) - 0.5; }
vec3 along(float t, float hot) {
  int w = int(aWho + 0.5);
  vec3 a = uFrom[w], b = uTo[w];
  vec3 d = b - a;
  vec2 n = normalize(vec2(-d.y, d.x));
  float k = t * 26.0;
  float jag = mix(h(floor(k)), h(floor(k) + 1.0), fract(k));
  float live = 0.75 + 0.25 * sin(uTime * 2.2 + aSeed * 30.0 + floor(k) * 1.7);
  float belly = sin(t * 3.14159);
  float off = aSide * belly * uSize * (0.26 + 0.05 * sin(uTime * 0.9 + aSeed * 9.0)) + jag * belly * uSize * (0.2 + hot * 0.3) * live;
  return a + d * t + vec3(n * off, 0.0);
}`;
const LINE_V = `${LINK}
void main() {
  float hot = uHot[int(aWho + 0.5)];
  gl_Position = projectionMatrix * modelViewMatrix * vec4(along(aT, hot), 1.0);
  vAlpha = (0.8 + hot * 0.2) * smoothstep(0.0, 0.03, uGrow - aT);
  vTint = uTints[int(aSide + 1.5)];
}`;
const DOT_V = `${LINK}
uniform float uPx;
void main() {
  float hot = uHot[int(aWho + 0.5)];
  float t = fract(aT + uTime * (0.07 + aSeed * 0.07));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(along(t, hot), 1.0);
  gl_PointSize = uPx * (5.0 + hot * 4.0);
  vAlpha = smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.9, t) * step(t, uGrow);
  vTint = uTints[int(aSide + 1.5)];
}`;
const LINE_F = `varying float vAlpha; varying vec3 vTint; void main() { gl_FragColor = vec4(vTint, vAlpha); }`;
const DOT_F = `varying float vAlpha; varying vec3 vTint;
void main() { float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(mix(vTint, vec3(1.0), 0.45), vAlpha * smoothstep(0.5, 0.18, d)); }`;
const SPARK_V = `
attribute vec3 aRand;
uniform float uTime, uPx;
uniform vec2 uSpan;
uniform vec3 uTints[3];
varying vec3 vTint; varying float vAlpha;
void main() {
  vec3 p = vec3((fract(aRand.x + uTime * 0.004 * (aRand.z - 0.3)) - 0.5) * uSpan.x, (fract(aRand.y + uTime * 0.012 * (0.3 + aRand.z)) - 0.5) * uSpan.y, -3.5 + aRand.z * 4.5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uPx * (1.8 + 4.6 * aRand.z * aRand.z);
  vAlpha = 0.25 + 0.6 * abs(sin(uTime * (0.5 + aRand.x) + aRand.y * 40.0));
  vTint = uTints[int(floor(fract(aRand.x * 17.3) * 2.6))];
}`;
const SPARK_F = `varying float vAlpha; varying vec3 vTint;
void main() { vec2 q = gl_PointCoord - 0.5; if (abs(q.x) * 1.7 + abs(q.y) > 0.5) discard; gl_FragColor = vec4(vTint, vAlpha); }`;

const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

export class MemoryWeb {
  /** ids: order of the nine things. place(i, x, y, size): where to put a label, in css px. */
  constructor(canvas, ids, place) {
    this.canvas = canvas;
    this.ids = ids;
    this.place = place;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.hot = ids.map(() => 0);
    this.hotGoal = ids.map(() => 0);
    this.pointer = new THREE.Vector2();
    this.lean = new THREE.Vector2();
    this.grow = 0;
    this.time = 0;
    this.slow = 0;
    this.running = false;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const key = new THREE.DirectionalLight(0xffe7c9, 2.3);
    key.position.set(-4, 6, 8);
    this.rim = new THREE.DirectionalLight(0xff3355, 2.6);
    this.rim.position.set(6, 1, -3);
    this.scene.add(key, this.rim);

    this.tints = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
    this.glow = glowTexture();
    this.buildSparks();
    this.buildCrystal();
    this.buildThings();
    this.buildThreads();
    this.setColours();
    this.resize();

    addEventListener('resize', () => this.running && this.resize());
    addEventListener('palettechange', () => this.setColours());
    canvas.parentElement.addEventListener('pointermove', (e) => {
      this.pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    });
  }

  setColours() {
    const maroon = document.documentElement.dataset.palette === 'maroon';
    const [a, b, c, rim, glass] = maroon
      ? ['#ef3f5c', '#f3dcb4', '#e0a04a', '#ff3355', '#7d1229']
      : ['#f0662f', '#f3f1ec', '#f6b53f', '#4aa8ff', '#16385f'];
    // Shader colours are written as they look on screen
    [a, b, c].forEach((hex, i) => this.tints[i].set(hex).convertLinearToSRGB());
    this.rim.color.set(rim);
    this.glass.forEach((m) => m.color.set(glass));
    this.innerGlow.material.color.set(a);
    this.edges.material.color.set(b);
    this.scribble.material.color.set(b);
    this.things.forEach((t) => t.halo.material.color.set(a));
    this.dirty = true;
  }

  buildSparks() {
    const n = innerWidth < 760 ? 90 : 600;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('aRand', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, Math.random), 3));
    this.sparks = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: SPARK_V,
        fragmentShader: SPARK_F,
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uSpan: { value: new THREE.Vector2() }, uTints: { value: this.tints } },
      })
    );
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = -5;
    this.scene.add(this.sparks);
  }

  buildCrystal() {
    this.core = new THREE.Group();
    this.scene.add(this.core);
    const points = [[0, -1.95], [0.78, -1.95], [1.02, -1.6], [1.02, 1.3], [0.6, 1.95], [0, 1.95]].map(([x, y]) => new THREE.Vector2(x, y));
    const raw = new THREE.LatheGeometry(points, 6).toNonIndexed();
    raw.computeVertexNormals();
    this.gem = new THREE.Group();
    this.core.add(this.gem);
    const glass = (side, opacity) =>
      new THREE.MeshStandardMaterial({ side, opacity, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0.25, envMapIntensity: 2.2 });
    this.glass = [glass(THREE.BackSide, 0.7), glass(THREE.FrontSide, 0.1)];
    this.glass.forEach((m, i) => {
      const mesh = new THREE.Mesh(raw, m);
      mesh.renderOrder = i ? 6 : 1;
      this.gem.add(mesh);
    });
    this.edges = new THREE.LineSegments(new THREE.EdgesGeometry(raw, 12), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }));
    this.edges.renderOrder = 7;
    this.gem.add(this.edges);

    this.innerGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, opacity: 0.5, depthWrite: false }));
    this.innerGlow.scale.set(2.3, 3.4, 1);
    this.innerGlow.position.y = -0.25;
    this.innerGlow.renderOrder = 2;
    this.core.add(this.innerGlow);

    const tex = new THREE.TextureLoader().load('assets/night-owl.webp', () => (this.dirty = true));
    tex.colorSpace = THREE.SRGBColorSpace;
    const me = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.33), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
    me.position.set(0.03, -0.56, 0);
    me.renderOrder = 4;
    this.core.add(me);

    // Scratchy lines around the crystal, like static
    const p = [];
    const loop = (rx, ry, rough, n) => {
      const ring = Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const k = 1 + (Math.random() - 0.5) * rough;
        return [Math.cos(a) * rx * k, Math.sin(a) * ry * k, (Math.random() - 0.5) * 0.6];
      });
      ring.forEach((v, i) => p.push(...v, ...ring[(i + 1) % n]));
    };
    for (let i = 0; i < 7; i++) loop(1.45 + i * 0.13, 2 + i * 0.09, 0.34, 46 + i * 9);
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const x = Math.cos(a) * (1.3 + Math.random() * 0.8);
      const y = Math.sin(a) * (1.5 + Math.random() * 0.9);
      const len = 0.4 + Math.random() * 1.1;
      const tilt = 0.35 + Math.random() * 0.25;
      p.push(x - len * 0.5 * tilt, y + len * 0.5, 0, x + len * 0.5 * tilt, y - len * 0.5, 0);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    this.scribble = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.17, depthWrite: false }));
    this.scribble.renderOrder = -2;
    this.scribble.position.z = -0.8;
    this.core.add(this.scribble);
  }

  buildThings() {
    this.things = this.ids.map((id, i) => {
      const holder = new THREE.Group();
      const model = OBJECTS[id]();
      model.userData.rest = model.rotation.clone();
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, transparent: true, opacity: 0.2, depthWrite: false }));
      halo.scale.setScalar(3.1);
      halo.position.z = -0.9;
      halo.renderOrder = -3;
      holder.add(model, halo);
      this.scene.add(holder);
      return { id, holder, model, halo, phase: i * 1.7, home: new THREE.Vector3(), size: 1 };
    });
  }

  buildThreads() {
    const steps = 52;
    const lines = [];
    const dots = [];
    this.ids.forEach((_, who) => {
      for (let side = -1; side <= 1; side++) {
        const seed = Math.random();
        for (let i = 0; i < steps; i++) lines.push([i / steps, side, seed, who], [(i + 1) / steps, side, seed, who]);
        dots.push([Math.random(), side, seed, who]);
      }
    });
    this.link = {
      uFrom: { value: this.ids.map(() => new THREE.Vector3()) },
      uTo: { value: this.ids.map(() => new THREE.Vector3()) },
      uHot: { value: this.hot },
      uTime: { value: 0 },
      uGrow: { value: 0 },
      uSize: { value: 1 },
      uPx: { value: 1 },
      uTints: { value: this.tints },
    };
    const make = (rows, Kind, vertexShader, fragmentShader) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows.length * 3), 3));
      ['aT', 'aSide', 'aSeed', 'aWho'].forEach((name, k) => geo.setAttribute(name, new THREE.Float32BufferAttribute(rows.map((r) => r[k]), 1)));
      const mesh = new Kind(geo, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: this.link, transparent: true, depthWrite: false }));
      mesh.frustumCulled = false;
      mesh.renderOrder = -1;
      this.scene.add(mesh);
    };
    make(lines, THREE.LineSegments, LINE_V, LINE_F);
    make(dots, THREE.Points, DOT_V, DOT_F);
  }

  resize() {
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    this.cssW = w;
    this.cssH = h;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const halfH = VIEW_H / 2;
    const halfW = halfH * this.camera.aspect;
    const tall = w / h < 1.05;
    this.isTall = tall;
    const map = tall ? TALL : WIDE;
    this.unit = tall ? Math.min(0.95, halfW / 3.1, halfH / 5.6) : Math.min(1.08, halfW / 6.4);
    const coreScale = tall ? Math.min(0.9, halfW / 2.9) : Math.min(1, halfW / 5.4);
    this.core.scale.setScalar(coreScale);
    this.core.position.y = tall ? halfH * 0.1 : 0.1;

    const px = this.renderer.getPixelRatio();
    this.link.uPx.value = this.sparks.material.uniforms.uPx.value = px;
    this.link.uSize.value = this.unit;
    this.sparks.material.uniforms.uSpan.value.set(halfW * 2.9, halfH * 2.9);

    this.things.forEach((t, i) => {
      const [x, y, size] = map[t.id];
      t.size = size * this.unit;
      t.home.set(x * halfW, y * halfH, 0);
      const d = t.home.clone().sub(this.core.position);
      const reach = Math.min(1.15 * coreScale / Math.max(0.01, Math.abs(d.x)), 1.75 * coreScale / Math.max(0.01, Math.abs(d.y)));
      this.link.uFrom.value[i].copy(this.core.position).addScaledVector(d, Math.min(0.8, reach));
      this.link.uTo.value[i].copy(t.home).addScaledVector(d.normalize(), -0.5 * t.size);
      this.link.uFrom.value[i].z = this.link.uTo.value[i].z = -0.7;
      this.place(i, (x * 0.5 + 0.5) * w, (0.5 - y * 0.5) * h, (t.size * 1.5 * h) / VIEW_H);
    });
    this.dirty = true;
  }

  /**
   * Show one of the objects live on a popup's small canvas. Returns handles the
   * toys use: hold (excited or not), pulse, spin, look, and set for anything a
   * model understands, such as the bike's place on the trail.
   */
  showcase(id, canvas) {
    this.endShowcase();
    if (!this.showScene) {
      this.showScene = new THREE.Scene();
      this.showScene.environment = this.scene.environment;
      this.showScene.environmentIntensity = this.scene.environmentIntensity;
      const key = new THREE.DirectionalLight(0xffe7c9, 2.4);
      key.position.set(-3, 5, 6);
      this.showRim = this.rim.clone();
      this.showScene.add(key, this.showRim);
      this.showCamera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      this.showCamera.position.z = 3.85;
    }
    this.showRim.color.copy(this.rim.color);
    const model = OBJECTS[id]();
    const show = { model, canvas, ctx: canvas.getContext('2d'), rest: model.rotation.clone(), hot: 0, held: 0, until: 0, turn: 0, turnGoal: 0, look: new THREE.Vector2(), lookGoal: new THREE.Vector2() };
    this.showScene.add(model);
    this.show = show;
    const wake = () => (this.dirty = true);
    wake();
    return {
      hold: (on) => wake((show.held = on ? 1 : 0)),
      pulse: (seconds = 0.6) => wake((show.until = performance.now() + seconds * 1000)),
      spin: () => wake((show.turnGoal += Math.PI * 2)),
      look: (x, y) => wake(show.lookGoal.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1))),
      set: (name, value) => wake((model.userData[name] = value)),
    };
  }

  endShowcase() {
    if (!this.show) return;
    this.showScene.remove(this.show.model);
    this.show.model.traverse((o) => {
      o.geometry?.dispose();
      [o.material].flat().forEach((m) => {
        m?.map?.dispose();
        m?.dispose();
      });
    });
    this.show = null;
  }

  /** Drawn in a corner of the big canvas, copied to the popup, then painted over. */
  drawShow(dt, t) {
    const s = this.show;
    const w = s.canvas.clientWidth;
    const h = s.canvas.clientHeight;
    if (!w) return;
    const soft = this.still ? 1 : 1 - Math.exp(-dt * 7);
    s.hot += (Math.max(s.held, performance.now() < s.until ? 1 : 0) - s.hot) * soft;
    s.turn += (s.turnGoal - s.turn) * soft * 0.7;
    s.look.lerp(s.lookGoal, soft);
    s.model.rotation.y = s.rest.y + Math.sin(t * 0.6) * 0.28 + s.turn + s.look.x * 0.5;
    s.model.rotation.x = s.rest.x + Math.sin(t * 0.8) * 0.05 + s.look.y * 0.35;
    s.model.position.y = Math.sin(t * 1.1) * 0.03;
    s.model.userData.tick?.(t, s.hot);

    const px = this.renderer.getPixelRatio();
    const W = Math.round(w * px);
    const H = Math.round(h * px);
    if (s.canvas.width !== W || s.canvas.height !== H) {
      s.canvas.width = W;
      s.canvas.height = H;
    }
    this.showCamera.aspect = w / h;
    this.showCamera.updateProjectionMatrix();
    this.renderer.setViewport(0, 0, w, h);
    this.renderer.setScissor(0, 0, w, h);
    this.renderer.setScissorTest(true);
    this.renderer.render(this.showScene, this.showCamera);
    s.ctx.clearRect(0, 0, W, H);
    s.ctx.drawImage(this.canvas, 0, this.canvas.height - H, W, H, 0, 0, W, H);
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, this.cssW, this.cssH);
  }

  setHot(i, on) {
    this.hotGoal[i] = on ? 1 : 0;
    this.dirty = true;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.grow = this.still ? 1 : 0;
    this.last = 0;
    this.slow = 0;
    this.resize();
    requestAnimationFrame(this.frame);
  }

  stop() {
    this.running = false;
  }

  frame = (now) => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);
    const gap = this.last ? now - this.last : 16;
    this.last = now;
    if (this.still && !this.dirty && !this.show) return;
    this.dirty = false;
    // Fewer pixels if this device cannot keep up
    if (gap > 42 && gap < 200) this.slow++;
    else if (this.slow > 0) this.slow--;
    const ratio = this.renderer.getPixelRatio();
    if (this.slow > 24 && ratio > 0.8) {
      this.slow = 0;
      this.renderer.setPixelRatio(Math.max(0.75, ratio - 0.3));
      this.resize();
    }
    const dt = Math.min(1, gap / 1000); // follow the clock, so slow devices never crawl
    if (!this.still) this.time += dt;
    this.draw(dt);
  };

  draw(dt) {
    const t = this.time;
    this.grow = Math.min(1, this.grow + dt / 1.5);
    const soft = 1 - Math.exp(-dt * 5);
    this.lean.lerp(this.still ? this.lean : this.pointer, soft);
    this.camera.position.set(this.lean.x * 0.55, -this.lean.y * 0.35, DIST);
    this.camera.lookAt(0, 0, 0);

    this.gem.rotation.y = 0.32 + Math.sin(t * 0.35) * 0.28 + this.lean.x * 0.25;
    this.gem.rotation.z = Math.sin(t * 0.5) * 0.02;
    this.scribble.rotation.z = Math.sin(t * 0.13) * 0.16;
    this.scribble.material.opacity = (this.isTall ? 0.04 : 0.14) + Math.abs(Math.sin(t * 1.3)) * 0.06;
    this.innerGlow.material.opacity = 0.42 + Math.sin(t * 1.1) * 0.12;

    this.things.forEach((thing, i) => {
      this.hot[i] += (this.hotGoal[i] - this.hot[i]) * (1 - Math.exp(-dt * 9));
      const hot = this.hot[i];
      const g = Math.min(1, Math.max(0, this.grow * 1.9 - (i / 9) * 0.9));
      const out = 1 - (1 - g) ** 3;
      thing.holder.position.lerpVectors(this.core.position, thing.home, out);
      thing.holder.position.y += Math.sin(t * 0.9 + thing.phase) * 0.07 * this.unit;
      thing.holder.scale.setScalar(Math.max(0.001, thing.size * out * (1 + hot * 0.14)));
      const rest = thing.model.userData.rest;
      thing.model.rotation.y = rest.y + Math.sin(t * 0.55 + thing.phase) * 0.3 + hot * Math.sin(t * 2.4) * 0.35;
      thing.model.rotation.x = rest.x + Math.sin(t * 0.7 + thing.phase) * 0.06;
      thing.halo.material.opacity = (0.17 + hot * 0.25) * out;
      thing.model.userData.tick?.(t, hot);
    });
    if (this.show) this.drawShow(dt, t);
    this.link.uTime.value = this.sparks.material.uniforms.uTime.value = t;
    this.link.uGrow.value = this.grow * 1.1;
    this.renderer.render(this.scene, this.camera);
  }
}

/**
 * Hero artwork. The portrait is a plain image, so it paints immediately. A small
 * WebGL layer takes over only while something moves: the cursor brushing through
 * it, or an outfit change that scatters it into particles and rebuilds it.
 * Nothing renders when the picture is still.
 */
const LOOKS = ['cutout-1', 'cutout-3', 'cutout-2'].map((n) => `assets/loading/${n}.webp`);
const MORPH_MS = 1300;
const BRUSH_RADIUS = 95;

const VERTEX = `
attribute vec2 aUv;
attribute vec3 aRand;
uniform sampler2D uFrom, uTo;
uniform vec4 uRect; // portrait left, top, width, height in css px
uniform vec2 uView, uMouse;
uniform float uMix, uPush, uSize;
varying vec4 vColor;
void main() {
  float turn = smoothstep(0.0, 1.0, clamp(uMix * 1.5 - aRand.z * 0.5, 0.0, 1.0));
  vColor = mix(texture2D(uFrom, aUv), texture2D(uTo, aUv), turn);
  vec2 p = uRect.xy + aUv * uRect.zw;
  float burst = sin(turn * 3.14159);
  p += (aRand.xy - 0.5) * burst * vec2(360.0, 240.0);
  p.y -= burst * aRand.z * 90.0;
  vec2 away = p - uMouse;
  float d = length(away);
  p += normalize(away + 0.001) * smoothstep(${BRUSH_RADIUS}.0, 0.0, d) * uPush * (18.0 + aRand.z * 46.0);
  vec2 clip = p / uView * 2.0 - 1.0;
  gl_Position = vColor.a < 0.1 ? vec4(2.0) : vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = uSize * (1.0 - burst * 0.35);
}`;
const FRAGMENT = `
precision mediump float;
varying vec4 vColor;
void main() { gl_FragColor = vec4(vColor.rgb * vColor.a, vColor.a); }`;

const loadImage = async (src) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
};

export function initHeroPortrait() {
  const hero = document.getElementById('hero');
  const img = document.getElementById('hero-portrait');
  const canvas = document.getElementById('portrait-canvas');
  const button = document.getElementById('change-look');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let look = 0;
  let stage = null;
  let morphing = false;

  const swapPlain = async () => {
    look = (look + 1) % LOOKS.length;
    img.src = LOOKS[look];
  };
  if (still) {
    button.addEventListener('click', swapPlain);
    return;
  }

  const build = async () => {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 2) return null;

    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);

    const u = {};
    for (const name of ['uFrom', 'uTo', 'uRect', 'uView', 'uMouse', 'uMix', 'uPush', 'uSize']) {
      u[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(u.uFrom, 0);
    gl.uniform1i(u.uTo, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const textures = new Map();
    const textureFor = async (src) => {
      if (!textures.has(src)) {
        const image = await loadImage(src);
        const tex = gl.createTexture();
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        for (const [key, value] of [
          [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
          [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
          [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
          [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        ]) gl.texParameteri(gl.TEXTURE_2D, key, value);
        textures.set(src, tex);
      }
      return textures.get(src);
    };

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    ['aUv', 'aRand'].forEach((name, i) => {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, i ? 3 : 2, gl.FLOAT, false, 20, i ? 8 : 0);
    });

    let count = 0;
    const layout = () => {
      const box = canvas.getBoundingClientRect();
      const pic = img.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(box.width * dpr);
      canvas.height = Math.round(box.height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const step = Math.max(2, pic.height / 380);
      // Only the middle of each artwork holds the figure
      const cols = Math.ceil((pic.width * 0.56) / step);
      const rows = Math.ceil(pic.height / step);
      const data = new Float32Array(cols * rows * 5);
      for (let i = 0, k = 0; i < cols * rows; i++) {
        data[k++] = 0.22 + (((i % cols) + 0.5) / cols) * 0.56;
        data[k++] = (Math.floor(i / cols) + 0.5) / rows;
        data[k++] = Math.random();
        data[k++] = Math.random();
        data[k++] = Math.random();
      }
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      count = cols * rows;
      gl.uniform4f(u.uRect, pic.left - box.left, pic.top - box.top, pic.width, pic.height);
      gl.uniform2f(u.uView, box.width, box.height);
      gl.uniform1f(u.uSize, Math.ceil(step * dpr));
    };
    layout();
    addEventListener('resize', layout);

    return {
      textureFor,
      setPair(from, to) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, from);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, to);
      },
      draw(mix, push, x, y) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(u.uMix, mix);
        gl.uniform1f(u.uPush, push);
        gl.uniform2f(u.uMouse, x, y);
        gl.drawArrays(gl.POINTS, 0, count);
      },
      clear: () => gl.clear(gl.COLOR_BUFFER_BIT),
    };
  };

  const getStage = () => (stage ??= build());
  const rest = (s) => {
    img.classList.remove('is-replaced');
    s.clear();
  };

  // ---- Outfit change ----
  button.addEventListener('click', async () => {
    if (morphing) return;
    morphing = true;
    const s = await getStage();
    if (!s) {
      await swapPlain();
      morphing = false;
      return;
    }
    const next = (look + 1) % LOOKS.length;
    s.setPair(await s.textureFor(LOOKS[look]), await s.textureFor(LOOKS[next]));
    const start = performance.now();
    s.draw(0, 0, -999, -999);
    img.classList.add('is-replaced');
    img.src = LOOKS[next];
    look = next;
    const frame = async (now) => {
      const t = Math.min(1, Math.max(0, (now - start) / MORPH_MS));
      s.draw(t, 0, -999, -999);
      if (t < 1) return requestAnimationFrame(frame);
      await img.decode().catch(() => {});
      rest(s);
      morphing = false;
    };
    requestAnimationFrame(frame);
  });

  // ---- Brush through the portrait with a mouse ----
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let push = 0;
  let target = 0;
  let running = false;
  let mx = 0;
  let my = 0;
  let ex = 0;
  let ey = 0;
  let idle = 0;

  const loop = (s) => {
    if (morphing) {
      running = false;
      push = 0;
      return;
    }
    ex += (mx - ex) * 0.16;
    ey += (my - ey) * 0.16;
    push += (target - push) * 0.09;
    if (push < 0.012 && target === 0) {
      running = false;
      rest(s);
      return;
    }
    s.draw(0, push, ex, ey);
    img.classList.add('is-replaced');
    requestAnimationFrame(() => loop(s));
  };

  hero.addEventListener('pointermove', async (e) => {
    const pic = img.getBoundingClientRect();
    const near = Math.abs(e.clientX - (pic.left + pic.width / 2)) < pic.width * 0.24 && e.clientY > pic.top;
    mx = e.clientX;
    my = e.clientY - canvas.getBoundingClientRect().top;
    target = near ? 1 : 0;
    clearTimeout(idle);
    idle = setTimeout(() => (target = 0), 260);
    if (running || morphing || !near || hero.classList.contains('is-broken')) return;
    running = true;
    const s = await getStage();
    if (!s || morphing) {
      running = false;
      return;
    }
    const tex = await s.textureFor(LOOKS[look]);
    s.setPair(tex, tex);
    ex = mx;
    ey = my;
    loop(s);
  });
}

/** Blood runs from the bottom of the letters, then stops, so it costs nothing later. */
export async function initBlood() {
  const canvas = document.getElementById('blood-canvas');
  const lines = [...document.querySelectorAll('.hero-line i')];
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  await document.fonts.load('100px "Bebas Neue"').catch(() => {});

  let drips = [];
  const place = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 1.5);
    canvas.width = box.width * dpr;
    canvas.height = box.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Find the real bottom edge of each letter, so nothing drips out of thin air
    const probe = document.createElement('canvas');
    probe.width = box.width;
    probe.height = box.height;
    const pc = probe.getContext('2d', { willReadFrequently: true });
    lines.forEach((line) => {
      const r = line.getBoundingClientRect();
      const style = getComputedStyle(line);
      const m = (pc.font = `${style.fontSize} "Bebas Neue"`) && pc.measureText(line.textContent);
      const lineBox = parseFloat(style.lineHeight);
      const glyph = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      const base = line.offsetTop + (lineBox - glyph) / 2 + m.fontBoundingBoxAscent;
      const top = line.offsetParent.getBoundingClientRect().top - box.top;
      pc.fillText(line.textContent, r.left - box.left, top + base);
    });
    const { data, width, height } = pc.getImageData(0, 0, probe.width, probe.height);
    const limit = Math.min(height, Math.round(height * 0.62));
    const edge = (x) => {
      for (let y = limit; y > 0; y--) if (data[(y * width + x) * 4 + 3] > 200) return y;
      return 0;
    };
    const rows = lines.map((line) => {
      // Layout position, because the name may still be sliding into place
      const top = line.offsetParent.getBoundingClientRect().top - box.top + line.offsetTop;
      return { bottom: top + line.offsetHeight, size: line.offsetHeight };
    });
    const count = Math.round(Math.max(14, width / 48));
    drips = [];
    for (let i = 0; i < count; i++) {
      const x = Math.round(((i + Math.random()) / count) * (width - 20)) + 10;
      const y = edge(x);
      const r = 1.6 + Math.random() * Math.min(3.6, width / 300);
      const level = (dx) => Math.abs(edge(Math.min(width - 1, Math.max(0, x + dx))) - y) < 3;
      // Only the foot of a letter bleeds, not a crossbar or a curve
      const atFoot = rows.some((row) => y < row.bottom && row.bottom - y < row.size * 0.2);
      if (!y || !atFoot || !level(4) || !level(-4)) continue;
      const max = height * (0.05 + Math.random() ** 2 * 0.3);
      drips.push({ x, y: y - 2, r, max, len: still ? max : 0, wait: Math.random() * 260, v: 0.25 + Math.random() * 0.75 });
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#c81e22';
    for (const d of drips) {
      if (d.len < 1) continue;
      const tip = d.y + d.len;
      ctx.beginPath();
      ctx.moveTo(d.x - d.r * 1.5, d.y);
      ctx.quadraticCurveTo(d.x - d.r * 0.6, d.y + Math.min(14, d.len * 0.5), d.x - d.r * 0.6, tip - d.r);
      ctx.arc(d.x, tip, d.r, Math.PI, 0, true);
      ctx.lineTo(d.x + d.r * 0.6, d.y + Math.min(14, d.len * 0.5));
      ctx.quadraticCurveTo(d.x + d.r * 0.6, d.y + 4, d.x + d.r * 1.5, d.y);
      ctx.fill();
    }
  };

  let raf = 0;
  const run = () => {
    let moving = false;
    for (const d of drips) {
      if (d.wait-- > 0) moving = true;
      else if (d.max - d.len > 0.4) {
        d.len += Math.min(d.v, (d.max - d.len) * 0.02 + 0.05);
        moving = true;
      }
    }
    draw();
    canvas.dataset.state = moving ? Math.round(performance.now()) : 'dry';
    raf = moving ? requestAnimationFrame(run) : 0;
  };

  const start = () => {
    cancelAnimationFrame(raf);
    place();
    still ? draw() : run();
  };
  let width = innerWidth;
  let timer = 0;
  addEventListener('resize', () => {
    if (innerWidth === width) return; // phone address bar
    width = innerWidth;
    clearTimeout(timer);
    timer = setTimeout(start, 200);
  });
  start();
}
